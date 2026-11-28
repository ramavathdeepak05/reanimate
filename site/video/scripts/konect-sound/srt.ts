// Subtitles for a cut's voiceover, from its placed timeline (place.py): one cue per sentence, each line's time shared
// out by length, wrapped to two lines of 42 characters.   bun srt.ts <tl.json> <out.srt>
const [tlFile, out] = process.argv.slice(2);
const tl = JSON.parse(await Bun.file(tlFile).text());
const MAX = 42;
const stamp = (t: number) => {
  const ms = Math.round(t * 1000), p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const wrap = (s: string) => {
  if (s.length <= MAX) return s;
  const w = s.split(" ");
  let best = s, score = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(" "), b = w.slice(i).join(" ");
    const sc = Math.max(a.length, b.length) + (/[,:]$/.test(a) ? -6 : 0) + (a.length > MAX || b.length > MAX ? 100 : 0);
    if (sc < score) { score = sc; best = `${a}\n${b}`; }
  }
  return best;
};
const cues: string[] = [];
tl.lines.forEach((text: string, i: number) => {
  let parts = text.match(/[^.?!]+[.?!]+/g)?.map((s: string) => s.trim()) ?? [text];
  // a sentence too long for two lines is split at its middle comma
  parts = parts.flatMap((s: string) => {
    if (s.length <= 2 * MAX) return [s];
    const commas = [...s.matchAll(/, /g)].map((m) => m.index! + 1);
    if (!commas.length) return [s];
    const c = commas.reduce((a, b) => (Math.abs(b - s.length / 2) < Math.abs(a - s.length / 2) ? b : a));
    return [s.slice(0, c).trim(), s.slice(c).trim()];
  });
  // very short sentences ride with their neighbour ("Rebrand it.")
  const merged: string[] = [];
  for (const s of parts) {
    if (merged.length && (merged[merged.length - 1].length + s.length + 1 <= MAX)) merged[merged.length - 1] += ` ${s}`;
    else merged.push(s);
  }
  const total = merged.reduce((a, s) => a + s.length, 0);
  const end = Math.min(tl.starts[i] + tl.lengths[i] + 0.25, i + 1 < tl.starts.length ? tl.starts[i + 1] - 0.04 : tl.dur - 0.05);
  let t = tl.starts[i];
  for (const s of merged) {
    const d = ((end - tl.starts[i]) * s.length) / total;
    cues.push(`${cues.length + 1}\n${stamp(t)} --> ${stamp(t + d - 0.02)}\n${wrap(s)}\n`);
    t += d;
  }
});
await Bun.write(out, cues.join("\n"));
console.log(`${cues.length} cues -> ${out}`);
