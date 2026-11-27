// Writes the Konect ad's subtitles (the voice is never subtitled in the picture; the .srt ships beside the film)
// from the measured word times in src/konect/cues.js: one cue per sentence, split at its middle comma when it is
// too long for two lines of 42 characters, shown from its first word to its last word's end plus 0.3 s (never
// running into the next cue).
//
//   bun video/scripts/konect-srt.ts            # video/assets/konect/konect-ad.srt
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { SITE } from "./serve";
import { LINES } from "../src/konect/cues.js";

type Word = [string, number, number];
const MAX = 42;

// words a line should not end on
const WEAK = new Set(["a", "an", "the", "to", "of", "for", "per", "and", "with", "on", "what", "that"]);

/** Wraps text into at most two lines of MAX characters: balanced, preferring a break after punctuation and never
 * leaving a short function word at the end of the first line. */
function wrap(text: string): string[] {
  if (text.length <= MAX) return [text];
  const words = text.split(" ");
  let best: string[] = [text];
  let score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
    if (a.length > MAX || b.length > MAX) continue;
    const last = words[i - 1];
    const s = Math.abs(a.length - b.length) - (/[,:;]$/.test(last) ? 14 : 0) + (WEAK.has(last.toLowerCase()) ? 12 : 0);
    if (s < score) (score = s), (best = [a, b]);
  }
  return best;
}

/** Splits a sentence's words into cues that each fit two lines: at the comma nearest the middle, recursively. */
function split(words: Word[]): Word[][] {
  const text = words.map((w) => w[0]).join(" ");
  if (wrap(text).every((l) => l.length <= MAX)) return [words];
  const mid = text.length / 2;
  let at = -1, d = Infinity;
  let pos = 0;
  words.forEach((w, i) => {
    pos += w[0].length + 1;
    if (i < words.length - 1 && /,$/.test(w[0]) && Math.abs(pos - mid) < d) (d = Math.abs(pos - mid)), (at = i);
  });
  if (at < 0) at = Math.floor(words.length / 2) - 1;
  return [...split(words.slice(0, at + 1)), ...split(words.slice(at + 1))];
}

const cues: { from: number; to: number; text: string[] }[] = [];
for (const line of LINES as { words: Word[] }[]) {
  let sentence: Word[] = [];
  for (const w of line.words) {
    sentence.push(w);
    if (/[.?!]$/.test(w[0])) {
      for (const part of split(sentence)) cues.push({ from: part[0][1], to: part[part.length - 1][2] + 0.3, text: wrap(part.map((p) => p[0]).join(" ")) });
      sentence = [];
    }
  }
  if (sentence.length) for (const part of split(sentence)) cues.push({ from: part[0][1], to: part[part.length - 1][2] + 0.3, text: wrap(part.map((p) => p[0]).join(" ")) });
}
cues.forEach((c, i) => {
  if (i + 1 < cues.length) c.to = Math.min(c.to, cues[i + 1].from - 0.05);
});

const stamp = (t: number) => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};
const srt = cues.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${c.text.join("\n")}\n`).join("\n");
const out = join(SITE, "video", "assets", "konect", "konect-ad.srt");
writeFileSync(out, srt);
console.log(`${cues.length} cues → ${out}`);
