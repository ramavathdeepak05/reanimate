// The timeline of a shorter cut of the Konect ad (src/konect/cuts.js): what each segment keeps, whether the film's
// cuts still sit on the music's grid, and the times the sound tools and the checks need.
//
//   bun video/scripts/konect-cut.ts short45 [--changes out/int2/check.json] [--json cut.json]
//
// --changes: a konect-check.ts --json report of the FULL film; its detected changes are mapped to the cut, giving
//            the changes to expect (konect-check.ts --events). --json: writes the cut's numbers for the sound tools.
import { readFileSync, writeFileSync } from "node:fs";
import { CUTS, compile } from "../src/konect/cuts.js";
import { HOLDS } from "../src/konect/shots.js";

const FPS = 30;
const BEAT = (60 / 105) * FPS; // 17.14 frames
const T0 = 0.07 * FPS; // the first beat, 2.1 frames
const args = process.argv.slice(2);
const name = args[0];
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
if (!CUTS[name]) throw new Error(`cut: one of ${Object.keys(CUTS).join(", ")}`);
const { map, spans, outOf, shown } = compile(CUTS[name]);
const N = map.length;
const sec = (n: number) => (n / FPS).toFixed(2);

console.log(`${name}: ${N} frames, ${sec(N)} s (${spans.length} segments, ${1950 - N} frames shorter than the film)`);
console.log("\nsegments: source [from, to) x speed -> output [from, to)");
for (const [o0, o1, a, b, x] of spans) console.log(`  [${a}, ${b})${x > 1 ? ` x${x}` : ""}`.padEnd(22) + `-> [${o0}, ${o1})  ${sec(o0)}-${sec(o1)} s`);

// ---- the cuts that sit on the music: the frames removed before each must be a whole number of half-beats ----
// kind "beat": a hard cut between beats of the film, which should stay on a full beat; "half": on a half-beat
const ANCHORS: [number, string, "beat" | "half"][] = [
  [37, "b1 cut to the table", "half"], [71, "b1 the violet panel", "half"], [148, "b2 cut to the colour field", "beat"], [225, "b2 cut back to the table", "beat"],
  [277, "b3 the card turns (H2)", "beat"], [620, "b4 cut to black", "beat"], [757, "b4 the yank (H4)", "half"], [774, "b5 the Konect card slaps", "half"],
  [895, "b5 cut to paper", "beat"], [1048, "b6 entered on the typed request", "half"], [1211, "b6 cut inside the tile", "half"], [1305, "b7 the pile (H6)", "beat"],
  [1460, "b7 the line turns green", "half"], [1477, "b7 cut to paper", "beat"], [1580, "b8 the lanes (H7)", "beat"], [1650, "b8 cut to '5'", "beat"],
  [1785, "b9 orange (H8)", "beat"], [1854, "b9 the dog-ear: the music's final hit", "beat"], [1869, "b9 the logo", "half"],
];
let bad = 0;
console.log("\nanchors: source frame -> output frame (s) | removed before | off the grid by (frames)");
for (const [f, what, kind] of ANCHORS) {
  if (!shown(f)) { console.log(`  f${f} ${what}: NOT SHOWN`); bad++; continue; }
  const o = outOf(f), removed = f - o, unit = kind === "beat" ? BEAT : BEAT / 2;
  const drift = removed - Math.round(removed / unit) * unit;
  const ok = Math.abs(drift) <= 1.0;
  if (!ok) bad++;
  console.log(`  f${String(f).padEnd(5)} -> ${String(o).padEnd(5)} ${sec(o).padStart(6)} s | ${String(removed).padStart(4)} = ${(removed / BEAT).toFixed(2)} beats | ${drift >= 0 ? "+" : ""}${drift.toFixed(1)} ${ok ? "" : "  OFF"}  ${what}`);
}
const hit = outOf(1854);
const bars = (hit - T0) / (4 * BEAT);
const onBar = Math.abs(bars - Math.round(bars)) * 4 * BEAT <= 1.0;
if (!onBar) bad++;
console.log(`the final hit is ${bars.toFixed(3)} bars after the first beat${onBar ? "" : "  NOT ON A BAR LINE"}`);

// ---- hand-overs that only work between neighbouring frames ----
console.log("\nhand-over pairs:");
for (const [a, b] of [[276, 277], [762, 763], [1304, 1305], [1579, 1580], [1784, 1785]]) {
  const ok = shown(a) && shown(b) && outOf(b) === outOf(a) + 1;
  if (!ok) bad++;
  console.log(`  f${a} | f${b}: ${ok ? "adjacent" : "BROKEN"}`);
}

// ---- for the scorecard: the declared holds and, from the full film's detected changes, the changes to expect ----
const holds = HOLDS.map(([a, b]: number[]) => [outOf(Math.round(a * FPS)) / FPS, Math.min(N, outOf(Math.min(1949, Math.round(b * FPS)))) / FPS]);
console.log(`\nkonect-check.ts --holds ${holds.map(([a, b]: number[]) => `${a.toFixed(2)}-${b.toFixed(2)}`).join(",")}`);
let events: number[] = [];
const ch = opt("--changes");
if (ch) {
  const src: number[] = JSON.parse(readFileSync(ch, "utf8")).changes;
  const outs = [...new Set(src.map((c) => outOf(Math.round(c * FPS))))].filter((o) => o > 0 && o < N).sort((a, b) => a - b);
  for (const o of outs) if (!events.length || o - events[events.length - 1] * FPS >= 6) events.push(o / FPS);
  // every splice is a change too, unless the frames on both sides are the same shot at rest (those are listed below)
  console.log(`expected changes (${events.length}): ${events.map((e) => e.toFixed(2)).join(" ")}`);
}
console.log("splices (output frame: source before | after):");
for (let i = 1; i < spans.length; i++) if (spans[i][2] !== spans[i - 1][3]) console.log(`  ${spans[i][0]} (${sec(spans[i][0])} s): f${map[spans[i][0] - 1]} | f${spans[i][2]}`);
console.log("beat starts for konect-audit.ts:", [0, 148, 277, 483, 737, 963, 1305, 1580, 1785].map((f) => Math.min(N, outOf(f))).join(", "), N);

// ---- on-screen words and what the voice lines hang on (source frames from the scenes) ----
const WORDS: [string, number][] = [
  ["Check", 78], ["inside.", 91], ["Same", 148], ["New", 219], ["logo.", 224], ["Rent it. (lands)", 285], ["Rebrand it. (lands)", 323], ["Bill you. (lands)", 371], ["PER SEAT seal (lands)", 400],
  ["Nobody", 622], ["shows", 683], ["underneath.", 703], ["Konect card (slap)", 774], ["All of this", 895], ["one chat.", 907], ["Managed", 1098], ["Approved (the tap)", 1262],
  ["One", 1341], ["price.", 1346], ["AI", 1390], ["included.", 1398], ["Nearly", 1480], ["3x", 1491], ["output.", 1514], ["5", 1650], ["14", 1696], ["90%", 1732], ["fewer", 1758], ["errors", 1767],
  ["Stop", 1809], ["wrappers.", 1834], ["Konect logo", 1869], ["BY QUAICU", 1879],
];
console.log("\non-screen words: output time (source frame)");
const words: Record<string, number> = {};
for (const [w, f] of WORDS) {
  words[w] = outOf(f) / FPS;
  console.log(`  ${sec(outOf(f)).padStart(6)} s  ${w}${shown(f) ? "" : `  (f${f} is skipped: first seen on f${map[outOf(f)]})`}`);
}

if (bad) console.log(`\n${bad} RULE(S) BROKEN`);
else console.log("\nall rules hold");
const out = opt("--json");
if (out) {
  writeFileSync(out, JSON.stringify({ name, frames: N, fps: FPS, dur: N / FPS, beat: 60 / 105, t0: 0.07, hit: hit / FPS, hold: [outOf(620) / FPS, outOf(757) / FPS], holds, events, words, map }, null, 1));
  console.log(`wrote ${out}`);
}
process.exit(bad ? 1 : 0);
