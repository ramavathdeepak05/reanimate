// Blind pairwise tournament between voice samples, judged by listening models.
//   bun judge.ts <name> <criterion-file> <label=clip.wav> ...
// Every pair is played in both orders to each judge model; a clip's score is its share of wins.
import { ask, audioPart } from "./gem.ts";
const [name, critFile, ...items] = process.argv.slice(2);
const criterion = await Bun.file(critFile).text();
const clips = items.map((s) => ({ label: s.split("=")[0], file: s.split("=")[1] }));
const MODELS = (process.env.JUDGES ?? "gemini-2.5-pro,gemini-pro-latest").split(",");
const parts = new Map(clips.map((c) => [c.label, audioPart(c.file)]));
type Game = { a: string; b: string; model: string; winner: string; reason: string };
const games: Game[] = [];
const jobs: (() => Promise<void>)[] = [];
for (let i = 0; i < clips.length; i++) for (let j = 0; j < clips.length; j++) if (i !== j) for (const model of MODELS)
  jobs.push(async () => {
    const a = clips[i].label, b = clips[j].label; // a is played first
    const text = `${criterion}\n\nYou will hear two clips of the same script. The first audio is Clip A, the second is Clip B. Reply with JSON only: {"winner": "A" or "B", "margin": "clear" or "slight", "reason": "one sentence naming what you heard"}`;
    try {
      const r = JSON.parse(await ask(model, [{ text }, { text: "Clip A:" }, parts.get(a), { text: "Clip B:" }, parts.get(b)], true, 0.2));
      games.push({ a, b, model, winner: r.winner === "A" ? a : r.winner === "B" ? b : "?", reason: `${r.margin}: ${r.reason}` });
    } catch (e) { games.push({ a, b, model, winner: "?", reason: String(e).slice(0, 80) }); }
  });
let k = 0;
await Promise.all(Array.from({ length: 12 }, async () => { while (k < jobs.length) await jobs[k++](); }));
const rows = clips.map((c) => {
  const g = games.filter((x) => (x.a === c.label || x.b === c.label) && x.winner !== "?");
  const per = Object.fromEntries(MODELS.map((m) => { const gm = g.filter((x) => x.model === m); return [m, gm.length ? +(gm.filter((x) => x.winner === c.label).length / gm.length).toFixed(2) : null]; }));
  return { label: c.label, score: g.length ? g.filter((x) => x.winner === c.label).length / g.length : 0, n: g.length, per };
}).sort((x, y) => y.score - x.score);
const firstWins = games.filter((g) => g.winner === g.a).length / games.filter((g) => g.winner !== "?").length;
// how often the two orders of the same pair agree, per model
let agree = 0, tot = 0;
for (const m of MODELS) for (let i = 0; i < clips.length; i++) for (let j = i + 1; j < clips.length; j++) {
  const x = games.find((g) => g.model === m && g.a === clips[i].label && g.b === clips[j].label), y = games.find((g) => g.model === m && g.a === clips[j].label && g.b === clips[i].label);
  if (x && y && x.winner !== "?" && y.winner !== "?") { tot++; if (x.winner === y.winner) agree++; }
}
await Bun.write(`judge-${name}.json`, JSON.stringify({ rows, firstWins, orderAgreement: agree / tot, games }, null, 1));
console.log(`first-played clip wins ${(firstWins * 100).toFixed(0)}% of games; both orders agree on ${(100 * agree / tot).toFixed(0)}% of pairs; failed games ${games.filter((g) => g.winner === "?").length}`);
for (const r of rows) console.log(r.label.padEnd(24), (r.score * 100).toFixed(0).padStart(3) + "%", JSON.stringify(r.per));
