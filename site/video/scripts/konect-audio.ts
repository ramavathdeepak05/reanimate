// The sound of the Konect ad (konect.html): the voiceover, the word timings the scenes are cut to, and the mix.
//
//   bun video/scripts/konect-audio.ts voice [--only 3,9]   # speak the lines with Gemini (needs GEMINI_API_KEY)
//   bun video/scripts/konect-audio.ts timings              # src/konect/vo.js: when each word is said (Gemini again)
//   bun video/scripts/konect-audio.ts mux                  # out/konect.mp4 + voice (+ music) → out/konect-ad.mp4
//
// The lines are in assets/konect/vo/ as 01.flac … 09.flac, so `voice` and `timings` are only needed to change the words.
// `mux` adds assets/konect/music.* under the voice if there is one. Needs ffmpeg on PATH.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SITE } from "./serve";

const VIDEO = join(SITE, "video");
const VO = join(VIDEO, "assets", "konect", "vo");
const MODEL = "gemini-3.8-flash-tts";
const VOICE = "Charon";
export const DURATION = 65;

// Where each line starts (seconds), what is said, and how it is spelled for the voice when that differs.
const LINES: { at: number; text: string; say?: string }[] = [
  { at: 0.3, text: "That AI tool you pay for every month? Check what's inside." },
  { at: 4.2, text: "It's one of the same three AI models. With a new logo on it." },
  { at: 9.2, text: "They rent the AI, put a dashboard on top, and bill you per seat. For something you could have used yourself." },
  { at: 17.3, text: "And your team still has to learn that dashboard and click through it. Nobody tells you this. And nobody shows you what's underneath." },
  { at: 25.8, text: "Konect has no dashboard. Same AI, and we say so, connected straight to the systems you already run." },
  { at: 33.3, text: "And it isn't another tool for your team to fiddle with. It's a managed service. We build it, connect it, and keep it running. Your team just types what they need, and approves what matters." },
  { at: 44.7, text: "One price per person, with the AI included. Not a stack of subscriptions, and nearly three times the output from the team you already have." },
  { at: 53.2, text: "That's one client's team: 5 batches per person to 14, with 90% fewer errors.", say: "That's one client's team: five batches per person to fourteen, with ninety percent fewer errors." },
  { at: 60.3, text: "Stop paying for wrappers. Konect, by QUAICU.", say: "Stop paying for wrappers. Konect, by Kwai-koo." },
];

const file = (i: number) => join(VO, `${String(i + 1).padStart(2, "0")}.flac`);
const ff = (args: string[], input?: Buffer) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", ...args], { input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().slice(-600)}`);
  return r.stderr.toString();
};

async function voice(only: number[]) {
  mkdirSync(VO, { recursive: true });
  await Promise.all(
    LINES.map(async (line, i) => {
      if (only.length && !only.includes(i + 1)) return;
      // the speech model reads everything it is given aloud, so it gets the line and nothing else
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key(), "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: line.say ?? line.text }] }],
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
        }),
      });
      if (!res.ok) throw new Error(`line ${i + 1}: ${res.status} ${(await res.text()).slice(0, 300)}`);
      const part = (await res.json()).candidates[0].content.parts[0].inlineData;
      const raw = part.mimeType.includes("wav") ? [] : ["-f", "s16le", "-ar", "24000", "-ac", "1"];
      ff(["-v", "error", "-y", ...raw, "-i", "-", "-ac", "1", file(i)], Buffer.from(part.data, "base64"));
      console.log(`line ${i + 1} → ${file(i)}`);
    }),
  );
}

const key = () => {
  const k = process.env.GEMINI_API_KEY ?? process.env.GEMINI_API;
  if (!k) throw new Error("set GEMINI_API_KEY");
  return k;
};

// When each word starts: Gemini listens to the line next to its words and says when each one begins
// (within about a tenth of a second, which is close enough to cut pictures to).
async function timings() {
  const out = await Promise.all(
    LINES.map(async (line, i) => {
      const words = line.text.split(" ");
      const wav = spawnSync("ffmpeg", ["-v", "error", "-i", file(i), "-f", "wav", "-"], { maxBuffer: 1 << 28 }).stdout;
      const dur = (wav.length - 44) / 2 / 24000;
      const ask = `This audio is a voiceover line. Its ${words.length} words, in order, are: ${JSON.stringify(words)}. Give the time each word starts, in seconds from the start of the audio, to the nearest 0.01 s. Listen carefully to the pauses. Return a JSON list of exactly ${words.length} numbers.`;
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent", {
        method: "POST",
        headers: { "x-goog-api-key": key(), "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: ask }, { inlineData: { mimeType: "audio/wav", data: wav.toString("base64") } }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0 },
        }),
      });
      if (!res.ok) throw new Error(`line ${i + 1}: ${res.status} ${(await res.text()).slice(0, 300)}`);
      const at: number[] = JSON.parse((await res.json()).candidates[0].content.parts.at(-1).text);
      if (at.length !== words.length || at.some((v, k) => typeof v !== "number" || v > dur || (k && v < at[k - 1]))) throw new Error(`line ${i + 1}: bad timings ${JSON.stringify(at)}`);
      return { at: line.at, end: Number((line.at + dur).toFixed(2)), words: words.map((w, k) => [w, Number((line.at + at[k]).toFixed(2))]) };
    }),
  );
  const js = `// Written by scripts/konect-audio.ts timings. When each word of the voiceover starts, in seconds.\nexport const DURATION = ${DURATION};\nexport const VO = ${JSON.stringify(out, null, 1).replace(/\[\s+("[^"]*"),\s+([\d.]+)\s+\]/g, "[$1, $2]")};\n`;
  writeFileSync(join(VIDEO, "src", "konect", "vo.js"), js);
  for (const [i, l] of out.entries()) console.log(`line ${i + 1}: ${l.at} – ${l.end}`);
}

function mux() {
  const src = join(VIDEO, "out", "konect.mp4");
  if (!existsSync(src)) throw new Error("render first: bun video/scripts/render.ts --page konect.html");
  const music = readdirSync(join(VIDEO, "assets", "konect")).find((f) => /^music\./.test(f));
  const inputs = ["-i", src, ...LINES.flatMap((_, i) => ["-i", file(i)])];
  const delayed = LINES.map((l, i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(l.at * 1000)}:all=1[v${i}]`);
  let graph = `${delayed.join(";")};${LINES.map((_, i) => `[v${i}]`).join("")}amix=inputs=${LINES.length}:normalize=0,acompressor=threshold=-18dB:ratio=3:attack=5:release=120:makeup=2,apad=whole_dur=${DURATION}[voice]`;
  if (music) {
    inputs.push("-i", join(VIDEO, "assets", "konect", music));
    // the music sits under the voice, dips while it speaks and fades at the end
    graph += `;[voice]asplit[vo][key];[${LINES.length + 1}:a]aresample=48000,atrim=0:${DURATION},volume=0.5,afade=t=in:d=0.4,afade=t=out:st=${DURATION - 1.6}:d=1.6[m];[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];[vo][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]`;
  } else graph += `;[voice]alimiter=limit=0.95[a]`;
  const dest = join(VIDEO, "out", "konect-ad.mp4");
  ff(["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", String(DURATION), "-movflags", "+faststart", dest]);
  console.log(`wrote ${dest}${music ? ` with ${music}` : " (voice only)"}`);
}

const [cmd, ...rest] = process.argv.slice(2);
const only = rest.includes("--only") ? rest[rest.indexOf("--only") + 1].split(",").map(Number) : [];
if (cmd === "voice") await voice(only);
else if (cmd === "timings") await timings();
else if (cmd === "mux") mux();
else console.log("usage: bun video/scripts/konect-audio.ts voice|timings|mux");
