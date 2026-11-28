// Record a full nine-line voice set in one voice: several takes per line, each checked word for word by a listening
// model; the take kept is an exact one that fits its slot (the middle one by length, so neither rushed nor dragging).
//   bun voset.ts <en|hi> <voice> [takes=4] [--only 1,7]
import { mkdirSync, copyFileSync, existsSync } from "node:fs";
import { speak } from "./tts.ts";
import { ask, audioPart } from "./gem.ts";
import { EN_IN, HINGLISH, SLOTS, STYLE, say } from "./lines.ts";
import { spoken } from "./dur.ts";
const [lang, voice, takesArg] = process.argv.slice(2);
const TAKES = Number(takesArg && !takesArg.startsWith("--") ? takesArg : 4);
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",").map(Number) : [];
const lines = lang === "en" ? EN_IN : HINGLISH;
const dir = `vo/sets/${lang}-${voice}`;
mkdirSync(`${dir}/takes`, { recursive: true });
const report: any[] = [];
await Promise.all(lines.map(async (text, i) => {
  if (only.length && !only.includes(i + 1)) return;
  const takes = await Promise.all(Array.from({ length: TAKES }, async (_, k) => {
    const f = `${dir}/takes/${i + 1}-${k}.wav`;
    try {
      await speak(voice, say(text), STYLE, f);
      const v = JSON.parse(await ask("gemini-2.5-pro", [{ text: `This is one take of a voiceover line. The script is: "${say(text)}". Listen and reply with JSON only: {"heard": "exactly what is said, romanised", "exact": true if every scripted word is said, in order, with nothing added, dropped or garbled (numbers may be written as digits), "issue": "what is wrong, or empty"}` }, audioPart(f)], true, 0));
      return { f, len: spoken(f).len, exact: !!v.exact, issue: v.issue ?? "" };
    } catch (e) { return { f, len: 99, exact: false, issue: String(e).slice(0, 80) }; }
  }));
  const ok = takes.filter((t) => t.exact);
  const fits = ok.filter((t) => t.len <= SLOTS[i]).sort((a, b) => a.len - b.len);
  const pick = fits.length ? fits[Math.floor(fits.length / 2)] : (ok.length ? ok : takes).sort((a, b) => a.len - b.len)[0];
  copyFileSync(pick.f, `${dir}/0${i + 1}.wav`);
  report[i] = { line: i + 1, len: +pick.len.toFixed(2), slot: SLOTS[i], fits: pick.len <= SLOTS[i], exact: pick.exact, exactTakes: ok.length, fitTakes: fits.length, issue: pick.issue };
}));
for (const r of report) if (r) console.log(JSON.stringify(r));
