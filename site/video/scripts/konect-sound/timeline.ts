// The sound timeline of a cut: where each voice line starts, how long it may be, where the music's final hit and
// the filter dip go.   bun timeline.ts <cut.json> <out.json>
// cut.json comes from scripts/konect-cut.ts. The starts written here are a first estimate (each line's first
// anchored word on its picture, at about 3 words a second); place.py replaces them with measured ones.
import { CUT45, say } from "./lines.ts";
const [cutFile, out] = process.argv.slice(2);
const cut = JSON.parse(await Bun.file(cutFile).text());
const GAP = 0.15; // silence left before the next line
const words = (t: string) => say(t).toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);
const tl: any = { name: cut.name, dur: cut.dur, hit: cut.hit, hold: cut.hold, beat: cut.beat, t0: cut.t0, gap: GAP, lines: { en: CUT45.en, hi: CUT45.hi }, anchors: {}, starts: {}, slots: {} };
for (const lang of ["en", "hi"] as const) {
  const lines = CUT45[lang];
  // each anchor as [index of the spoken word in the line, the on-screen time it should meet]
  tl.anchors[lang] = lines.map((t, i) => CUT45.anchors[lang][i].map(([w, key]) => {
    const k = words(t).indexOf(w);
    if (k < 0 || cut.words[key] === undefined) throw new Error(`line ${i + 1} (${lang}): no word "${w}" or no on-screen "${key}"`);
    return [k, cut.words[key]];
  }));
  const starts = tl.anchors[lang].map((a: number[][], i: number) => Math.max(i === 0 ? 0.3 : 0, a[0][1] - a[0][0] * 0.33));
  for (let i = 1; i < starts.length; i++) starts[i] = Math.max(starts[i], starts[i - 1] + 1.5);
  tl.starts[lang] = starts.map((s: number) => +s.toFixed(2));
  tl.slots[lang] = starts.map((s: number, i: number) => +((i + 1 < starts.length ? starts[i + 1] : cut.dur - 0.35) - s - GAP).toFixed(2));
  console.log(lang, "starts", tl.starts[lang].join(" "), "| slots", tl.slots[lang].join(" "));
  lines.forEach((t, i) => console.log(`  ${i + 1}. ${words(t).length} words in ${tl.slots[lang][i]} s = ${(words(t).length / tl.slots[lang][i]).toFixed(1)} words/s`));
}
await Bun.write(out, JSON.stringify(tl, null, 1));
