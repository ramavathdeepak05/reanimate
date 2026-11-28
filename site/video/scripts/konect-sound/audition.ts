// Speak the whole script in many voices and report how each fits the slots.
//   bun audition.ts <en|hi> <voice,voice,...>
import { mkdirSync, existsSync } from "node:fs";
import { speak } from "./tts.ts";
import { EN_IN, HINGLISH, SLOTS, STYLE, say } from "./lines.ts";
import { spoken } from "./dur.ts";
const [lang, list] = process.argv.slice(2);
const lines = lang === "en" ? EN_IN : HINGLISH;
const voices = list.split(",");
const jobs: (() => Promise<void>)[] = [];
for (const v of voices) {
  mkdirSync(`vo/aud/${v}`, { recursive: true });
  lines.forEach((t, i) => jobs.push(async () => {
    const f = `vo/aud/${v}/${lang}-${i + 1}.wav`;
    if (!existsSync(f)) await speak(v, say(t), STYLE, f).catch((e) => console.log("FAIL", v, i + 1, String(e).slice(0, 120)));
  }));
}
let k = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (k < jobs.length) await jobs[k++](); }));
const table: any = {};
for (const v of voices) {
  const lens = lines.map((_, i) => (existsSync(`vo/aud/${v}/${lang}-${i + 1}.wav`) ? spoken(`vo/aud/${v}/${lang}-${i + 1}.wav`).len : NaN));
  const over = lens.map((l, i) => l / SLOTS[i]);
  table[v] = { total: lens.reduce((a, b) => a + b, 0), worst: Math.max(...over), overruns: over.filter((o) => o > 1.0).length, lens: lens.map((l) => +l.toFixed(2)) };
  console.log(v.padEnd(24), "total", table[v].total.toFixed(1), "worst", table[v].worst.toFixed(2), "overruns", table[v].overruns, table[v].lens.join(" "));
}
await Bun.write(`vo/aud/fit-${lang}.json`, JSON.stringify(table, null, 1));
