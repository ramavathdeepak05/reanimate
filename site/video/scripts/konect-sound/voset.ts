// Record a full nine-line voice set in one voice: several takes per line, each checked word for word by a listening
// model; the take kept is an exact one that fits its slot (the middle one by length, so neither rushed nor dragging).
//   bun voset.ts <en|hi> <voice> [takes=4] [--only 1,7] [--timeline tl.json] [--plain]
// --timeline: the lines and slots of a cut (timeline.ts); the set goes to vo/sets/<cut>-<lang>-<voice>.
// --plain: the original American voice's request (tts.ts speakPlain: a prebuilt voice, no direction).
import { mkdirSync, copyFileSync, existsSync } from "node:fs";
import { speak, speakPlain } from "./tts.ts";
import { ask, audioPart } from "./gem.ts";
import { EN_IN, HINGLISH, SLOTS, STYLE, say } from "./lines.ts";
import { spoken } from "./dur.ts";
const [lang, voice, takesArg] = process.argv.slice(2);
const TAKES = Number(takesArg && !takesArg.startsWith("--") ? takesArg : 4);
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",").map(Number) : [];
const tlFile = process.argv.includes("--timeline") ? process.argv[process.argv.indexOf("--timeline") + 1] : null;
const tl = tlFile ? JSON.parse(await Bun.file(tlFile).text()) : null;
const plain = process.argv.includes("--plain");
const lines: string[] = tl ? tl.lines[lang] : lang === "en" ? EN_IN : HINGLISH;
const slots: number[] = tl ? tl.slots[lang] : SLOTS;
const dir = `vo/sets/${tl ? `${tl.name}-` : ""}${lang}-${voice}`;
mkdirSync(`${dir}/takes`, { recursive: true });
const report: any[] = [];
const allTakes: any[] = []; // per line, every take with its length and whether it was word-perfect (place.py chooses among them)
await Promise.all(lines.map(async (text, i) => {
  if (only.length && !only.includes(i + 1)) return;
  const takes = await Promise.all(Array.from({ length: TAKES }, async (_, k) => {
    const f = `${dir}/takes/${i + 1}-${k}.wav`;
    try {
      if (plain) await speakPlain(voice, say(text), f);
      else await speak(voice, say(text), STYLE, f);
      const v = JSON.parse(await ask("gemini-2.5-pro", [{ text: `This is one take of a voiceover line. The script is: "${say(text)}". Listen and reply with JSON only: {"heard": "exactly what is said, romanised", "exact": true if every scripted word is said, in order, with nothing added, dropped or garbled (numbers may be written as digits), "issue": "what is wrong, or empty"}` }, audioPart(f)], true, 0));
      return { f, len: spoken(f).len, exact: !!v.exact, issue: v.issue ?? "" };
    } catch (e) { return { f, len: 99, exact: false, issue: String(e).slice(0, 80) }; }
  }));
  allTakes[i] = takes.map((t) => ({ file: t.f.split("/").pop(), len: +t.len.toFixed(3), exact: t.exact, issue: t.issue }));
  const ok = takes.filter((t) => t.exact);
  const fits = ok.filter((t) => t.len <= slots[i]).sort((a, b) => a.len - b.len);
  const pick = fits.length ? fits[Math.floor(fits.length / 2)] : (ok.length ? ok : takes).sort((a, b) => a.len - b.len)[0];
  copyFileSync(pick.f, `${dir}/0${i + 1}.wav`);
  report[i] = { line: i + 1, len: +pick.len.toFixed(2), slot: slots[i], fits: pick.len <= slots[i], exact: pick.exact, exactTakes: ok.length, fitTakes: fits.length, issue: pick.issue };
}));
for (const r of report) if (r) console.log(JSON.stringify(r));
// with --only, the other lines' takes are kept as they were listed
const listed = only.length && existsSync(`${dir}/takes.json`) ? JSON.parse(await Bun.file(`${dir}/takes.json`).text()) : [];
await Bun.write(`${dir}/takes.json`, JSON.stringify(lines.map((_, i) => allTakes[i] ?? listed[i] ?? []), null, 1));
