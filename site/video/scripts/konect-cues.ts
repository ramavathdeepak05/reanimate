// Measures when the Konect voiceover says each word, so pictures can land on the words. Two independent
// measurements, both in konect-align.py: onsets from the sound level alone (where speech starts after a
// pause), and word spans from forced alignment. The aligner marks a word where its letters are most certain,
// which for soft openings (s, f, th, w) is later than the sound starts. So:
//   - a word that follows a pause starts at its measured onset;
//   - any other word starts at its aligned start minus the aligner's lateness measured at the onsets
//     (median), but never before the previous word ends.
// The printed table shows, for every onset, how far the raw and the corrected aligner times are from it; the
// spread of the corrected ones is the error bar on mid-phrase cues.
//
//   bun video/scripts/konect-cues.ts            # writes src/konect/cues.js and prints the cue table
//
// Needs Python with torch, torchaudio, soundfile and numpy (PYTHON, default ../.reanimate/venv/bin/python).
// The voice files and line starts are the ones the mix used (scripts/konect-audio.ts), so film time = line
// start + time in the file.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SITE } from "./serve";

const VIDEO = join(SITE, "video");
const PYTHON = process.env.PYTHON ?? join(SITE, "..", ".reanimate", "venv", "bin", "python");

// As in konect-audio.ts: when each line starts in the film, its words, and how they were spelled for the voice.
const LINES: { at: number; text: string; say?: string }[] = [
  { at: 0.3, text: "That AI tool you pay for every month? Check what's inside." },
  { at: 4.2, text: "It's one of the same three AI models. With a new logo on it." },
  { at: 9.2, text: "They rent the AI, put a dashboard on top, and bill you per seat. For something you could have used yourself." },
  { at: 17.3, text: "And your team still has to learn that dashboard and click through it. Nobody tells you this. And nobody shows you what's underneath." },
  { at: 25.8, text: "Konect has no dashboard. Same AI, and we say so, connected straight to the systems you already run." },
  { at: 33.3, text: "And it isn't another tool for your team to fiddle with. It's a managed service. We build it, connect it, and keep it running. Your team just types what they need, and approves what matters." },
  { at: 44.7, text: "One price per person, with the AI included. Not a stack of subscriptions, and nearly three times the output from the team you already have." },
  { at: 53.2, text: "That's one client's team: 5 batches per person to 14, with 90% fewer errors." },
  { at: 60.3, text: "Stop paying for wrappers. Konect, by QUAICU." },
];

// how a display word is spoken, as the aligner's letters (a-z and ')
const SPOKEN: Record<string, string[]> = { ai: ["a", "i"], "5": ["five"], "14": ["fourteen"], "90%": ["ninety", "percent"], quaicu: ["kwai", "koo"] };
const tokens = (w: string) => {
  const k = w.toLowerCase().replace(/[^a-z0-9%']/g, "");
  return SPOKEN[k] ?? [k.replace(/[^a-z']/g, "")];
};

const file = (i: number) => join(VIDEO, "assets", "konect", "vo", `${String(i + 1).padStart(2, "0")}.flac`);

const tmp = mkdtempSync(join(tmpdir(), "konect-cues-"));
const jobs = LINES.map((l, i) => ({ file: file(i), tokens: l.text.split(" ").map(tokens) }));
writeFileSync(join(tmp, "jobs.json"), JSON.stringify(jobs));
const r = spawnSync(PYTHON, [join(VIDEO, "scripts", "konect-align.py"), join(tmp, "jobs.json"), join(tmp, "out.json")], { encoding: "utf8", maxBuffer: 1 << 26 });
if (r.status !== 0) throw new Error(`aligner failed:\n${r.stderr.slice(-1500)}`);
const measured: { words: [number, number, number][]; onsets: number[] }[] = JSON.parse(readFileSync(join(tmp, "out.json"), "utf8"));
rmSync(tmp, { recursive: true, force: true });
const durOf = (i: number) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file(i)], { encoding: "utf8" });
  return Number(r.stdout.trim());
};

// pair every onset with the aligned word nearest to it (within 0.25 s); the error is aligner minus onset
const pairs = measured.map(({ words: al, onsets }) =>
  onsets.map((o) => {
    const k = al.reduce((best, w, j) => (Math.abs(w[0] - o) < Math.abs(al[best][0] - o) ? j : best), 0);
    return { onset: o, k, err: al[k][0] - o, ok: Math.abs(al[k][0] - o) <= 0.25 };
  }),
);
const errs = pairs.flat().filter((p) => p.ok).map((p) => p.err).sort((x, y) => x - y);
const median = (v: number[]) => v[Math.floor(v.length / 2)];
const BIAS = median(errs);
const residuals = pairs.flat().filter((p) => p.ok).map((p) => p.err - BIAS);
const p90 = [...residuals].map(Math.abs).sort((x, y) => x - y)[Math.floor(residuals.length * 0.9)];

let bad = 0;
const lines = LINES.map((l, i) => {
  const words = l.text.split(" ");
  const al = measured[i].words;
  const starts: number[] = [];
  const source: string[] = [];
  for (let j = 0; j < words.length; j++) {
    const p = pairs[i].find((q) => q.ok && q.k === j);
    if (p) {
      starts.push(p.onset);
      source.push("onset");
    } else {
      starts.push(Math.max(j ? al[j - 1][1] : 0, al[j][0] - BIAS));
      source.push("aligned");
    }
  }
  for (const p of pairs[i]) if (!p.ok) bad++;
  return {
    at: l.at,
    end: Number((l.at + durOf(i)).toFixed(3)),
    words: words.map((w, j) => [w, Number((l.at + starts[j]).toFixed(3)), Number((l.at + al[j][1]).toFixed(3))] as [string, number, number]),
    phrases: pairs[i].filter((p) => p.ok).map((p) => Number((l.at + p.onset).toFixed(3))),
    pairs: pairs[i],
    source,
    scores: al.map((w) => w[2]),
  };
});

console.log(`aligner lateness at ${errs.length} onsets: median ${(BIAS * 1000).toFixed(0)} ms (range ${(errs[0] * 1000).toFixed(0)} to ${(errs.at(-1)! * 1000).toFixed(0)} ms)`);
console.log(`after correction, 90% of onsets are within ${(p90 * 1000).toFixed(0)} ms: the error bar on mid-phrase cues\n`);
for (const [i, l] of lines.entries()) {
  console.log(`line ${i + 1}  ${l.at.toFixed(2)}-${l.end.toFixed(2)}`);
  for (const p of l.pairs) {
    const name = p.ok ? `"${l.words[p.k][0]}"` : "no word within 0.25 s (breath or noise?)";
    console.log(`  onset ${(l.at + p.onset).toFixed(3)}  ${name}  aligner ${p.err >= 0 ? "+" : ""}${(p.err * 1000).toFixed(0)} ms, corrected ${p.err - BIAS >= 0 ? "+" : ""}${((p.err - BIAS) * 1000).toFixed(0)} ms`);
  }
  const low = l.words.filter((_, j) => l.scores[j] < 0.5).map((w) => w[0]);
  if (low.length) console.log(`  low-confidence words: ${low.join(" ")}`);
  console.log(`  ${l.words.map(([w, s]) => `${w}@${s.toFixed(2)}`).join(" ")}`);
}

const js = `// Written by scripts/konect-cues.ts. When the voiceover says each word, in film seconds. A word after a pause
// starts at its measured onset; other words at their forced-alignment start corrected by the aligner's measured
// lateness (${(BIAS * 1000).toFixed(0)} ms; 90% within ${(p90 * 1000).toFixed(0)} ms). words: [word as written, start, end]. phrases: onsets.
export const LINES = ${JSON.stringify(lines.map(({ at, end, words, phrases }) => ({ at, end, phrases, words })), null, 1).replace(/\[\s+("[^"]*"),\s+([\d.]+),\s+([\d.]+)\s+\]/g, "[$1, $2, $3]").replace(/\[\s+([\d.,\s]+?)\s+\]/g, (m, inner) => `[${inner.replace(/\s+/g, " ")}]`)};

/** When word i of line n (counting lines from 1) starts. */
export const word = (n, i) => LINES[n - 1].words[i][1];
/** When word i of line n ends. */
export const wordEnd = (n, i) => LINES[n - 1].words[i][2];
/** When the first word matching \`text\` (case and punctuation ignored) in line n starts; \`k\` picks a later match. */
export function at(n, text, k = 0) {
  const want = text.toLowerCase().replace(/[^a-z0-9%']/g, "");
  const hits = LINES[n - 1].words.filter(([w]) => w.toLowerCase().replace(/[^a-z0-9%']/g, "") === want);
  if (!hits[k]) throw new Error(\`no "\${text}" (#\${k}) in line \${n}\`);
  return hits[k][1];
}
`;
writeFileSync(join(VIDEO, "src", "konect", "cues.js"), js);
console.log(bad ? `\n${bad} onset(s) matched no word: look at them before trusting nearby cues` : "\nevery onset matched a word");
process.exit(bad ? 1 : 0);
