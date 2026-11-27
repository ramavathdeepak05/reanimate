// The Konect ad's motion scorecard: measures a rendered film (or the reference) from its frames and fails it
// below the gates in the redo plan. Everything is read from pixels, so it judges what was rendered, not what
// the scenes claim.
//
//   bun video/scripts/konect-check.ts <film.mp4> [--from 0 --to 9.21] [--holds 20.64-22.4,62.6-65]
//                                     [--events cues.json] [--json out.json]
//
// --holds    declared holds (start-end, seconds); stillness inside them is allowed
// --events   a JSON array of declared framing-change times; every detected change must match one (±2 frames)
//            and every declared one must be found
// Measures at 30 fps on a 480x270 grey copy: the mean absolute luma difference between consecutive frames
// ("diff", 0-255) and ffmpeg's scene-change score.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: "string" },
    to: { type: "string" },
    holds: { type: "string", default: "" },
    events: { type: "string" },
    json: { type: "string" },
    quiet: { type: "boolean", default: false },
  },
});
const film = positionals[0];
if (!film) throw new Error("usage: bun video/scripts/konect-check.ts <film.mp4> [--from s --to s]");

const FPS = 30;
const ACTIVE = 0.25; // a frame with visible motion
const STILL = 0.05; // a frame with none
const CHANGE = 0.1; // scene score that counts as a framing change (cuts and designed transitions)

// Gates from the plan (motion and rhythm). The reference must pass them and attempt 1 must fail.
const GATES = {
  activeShare: 0.7,
  maxUndeclaredHolds: 0, // holds of 0.5 s or more outside the declared ones
  minChanges: 24, // over the full 65 s; scaled by length for a section
  maxMedianShot: 2.5,
  minDiffBeforeChange: ACTIVE, // mean diff 0.6-0.1 s before each change: still visibly moving
};

const range = [...(a.from ? ["-ss", a.from] : []), ...(a.to ? ["-to", a.to] : [])];
const tmp = mkdtempSync(join(tmpdir(), "konect-check-"));
const [fDiff, fScore] = [join(tmp, "diff.txt"), join(tmp, "score.txt")];
const r = spawnSync(
  "ffmpeg",
  ["-hide_banner", "-v", "error", ...range, "-i", film, "-an", "-filter_complex",
    `[0:v]fps=${FPS},scale=480:270,format=gray,split[a][b];[a]tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=${fDiff}[x];[b]select='gte(scene,0)',metadata=print:key=lavfi.scene_score:file=${fScore}[y]`,
    "-map", "[x]", "-f", "null", "-", "-map", "[y]", "-f", "null", "-"],
  { maxBuffer: 1 << 30, encoding: "utf8" },
);
if (r.status !== 0) throw new Error(r.stderr.slice(-800));

const diffs = [...readFileSync(fDiff, "utf8").matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
const scores = [...readFileSync(fScore, "utf8").matchAll(/lavfi\.scene_score=([\d.]+)/g)].map((m) => Number(m[1]));
rmSync(tmp, { recursive: true, force: true });
const n = diffs.length;
const dur = n / FPS;
const t0 = Number(a.from ?? 0);

// framing changes: local peaks of the scene score above CHANGE, at least 6 frames apart
const changes: number[] = [];
for (let i = 1; i < scores.length; i++) {
  const s = scores[i];
  if (s < CHANGE) continue;
  if (scores[i - 1] > s || (scores[i + 1] ?? 0) > s) continue;
  const prev = changes.at(-1);
  if (prev !== undefined && i - prev < 6) continue;
  changes.push(i);
}
const changeTimes = changes.map((i) => t0 + i / FPS);
const shots = [0, ...changes, scores.length].slice(1).map((e, k, arr) => (e - (k ? arr[k - 1] : 0)) / FPS);
const median = (v: number[]) => (v.length ? [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)] : 0);

// holds: runs of still frames of 0.5 s or more
const declared = a.holds.split(",").filter(Boolean).map((h) => h.split("-").map(Number) as [number, number]);
const holds: { from: number; to: number; declared: boolean }[] = [];
for (let i = 0; i < n; ) {
  if (diffs[i] >= STILL) { i++; continue; }
  let j = i;
  while (j < n && diffs[j] < STILL) j++;
  if ((j - i) / FPS >= 0.5) {
    const from = t0 + i / FPS, to = t0 + j / FPS;
    holds.push({ from, to, declared: declared.some(([x, y]) => from >= x - 0.1 && to <= y + 0.1) });
  }
  i = j;
}

// motion just before each change
const before = changes.map((i) => {
  const s = diffs.slice(Math.max(0, i - 18), Math.max(0, i - 3));
  return s.length ? s.reduce((x, y) => x + y, 0) / s.length : 0;
});
// a change straight after a declared hold is designed (the black screen peeling off), so it is excused
const afterHold = (t: number) => declared.some(([x, y]) => t >= x && t <= y + 0.5);
const frozenCuts = changes
  .filter((_, k) => before[k] < GATES.minDiffBeforeChange)
  .map((i) => t0 + i / FPS)
  .filter((t) => !afterHold(t));

// energy: the sum of diffs in each second
const energy: number[] = [];
for (let s = 0; s < Math.floor(n / FPS); s++) energy.push(diffs.slice(s * FPS, (s + 1) * FPS).reduce((x, y) => x + y, 0));

const active = diffs.filter((d) => d >= ACTIVE).length / n;
const still = diffs.filter((d) => d < STILL).length / n;
const minChanges = Math.round((GATES.minChanges * dur) / 65);
const result = {
  film, from: t0, seconds: Number(dur.toFixed(2)), frames: n,
  activeShare: Number(active.toFixed(3)), stillShare: Number(still.toFixed(3)),
  medianEnergy: Number(median(energy).toFixed(1)),
  changes: changeTimes.map((t) => Number(t.toFixed(2))), changeCount: changes.length,
  medianShot: Number(median(shots).toFixed(2)),
  holds: holds.map((h) => ({ from: Number(h.from.toFixed(2)), to: Number(h.to.toFixed(2)), declared: h.declared })),
  frozenBeforeChange: frozenCuts.map((t) => Number(t.toFixed(2))),
  diffBeforeChange: changes.map((i, k) => [Number((t0 + i / FPS).toFixed(2)), Number(before[k].toFixed(2))]),
  gates: {} as Record<string, { value: number | string; gate: string; pass: boolean }>,
};
const g = result.gates;
g.motion = { value: result.activeShare, gate: `>= ${GATES.activeShare}`, pass: active >= GATES.activeShare };
const undeclared = holds.filter((h) => !h.declared).length;
g.holds = { value: undeclared, gate: `undeclared holds <= ${GATES.maxUndeclaredHolds}`, pass: undeclared <= GATES.maxUndeclaredHolds };
g.changes = { value: changes.length, gate: `>= ${minChanges} (24 per 65 s)`, pass: changes.length >= minChanges };
g.medianShot = { value: result.medianShot, gate: `<= ${GATES.maxMedianShot} s`, pass: median(shots) <= GATES.maxMedianShot };
g.noFreezeBeforeChange = { value: frozenCuts.length, gate: "0 changes after a freeze", pass: frozenCuts.length === 0 };

if (a.events) {
  const want: number[] = JSON.parse(await Bun.file(a.events).text());
  const tol = 2 / FPS + 1e-6;
  const missing = want.filter((w) => !changeTimes.some((c) => Math.abs(c - w) <= tol));
  const extra = changeTimes.filter((c) => !want.some((w) => Math.abs(c - w) <= tol));
  g.declaredChanges = { value: `${missing.length} missing, ${extra.length} undeclared`, gate: "0 and 0", pass: !missing.length && !extra.length };
}

const pass = Object.values(g).every((x) => x.pass);
if (a.json) writeFileSync(a.json, JSON.stringify({ ...result, pass }, null, 1));
if (!a.quiet) {
  console.log(`${film}  ${result.seconds} s, ${n} frames`);
  console.log(`  still ${(still * 100).toFixed(1)}%, median energy ${result.medianEnergy}/s, ${changes.length} changes, median shot ${result.medianShot} s`);
  if (holds.length) console.log(`  holds: ${holds.map((h) => `${h.from.toFixed(2)}-${h.to.toFixed(2)}${h.declared ? " (declared)" : ""}`).join(", ")}`);
  for (const [k, v] of Object.entries(g)) console.log(`  ${v.pass ? "pass" : "FAIL"}  ${k}: ${v.value} (${v.gate})`);
  console.log(pass ? "PASS" : "FAIL");
}
process.exit(pass ? 0 : 1);
