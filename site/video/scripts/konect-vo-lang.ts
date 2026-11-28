// Voiceovers in other languages for the Konect ad, laid over the finished picture.
//
//   bun video/scripts/konect-vo-lang.ts voice <lang> [--only 3,9]   # speak the lines (needs GEMINI_API_KEY or GEMINI_API)
//   bun video/scripts/konect-vo-lang.ts fit <lang>                  # report each line's length against its slot
//   bun video/scripts/konect-vo-lang.ts mix <lang> <picture.mp4>    # out/final/konect-ad-<lang>.mp4
//
// The picture is cut to the original English voice, so every line keeps the original line's start time and has to end
// before the next line starts. A line that runs long is sped up (at most 12%) in the mix; the pitch is kept.
// The original voice lives in assets/konect/vo/ and is made by konect-audio.ts; this script never touches it.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const VIDEO = join(dirname(new URL(import.meta.url).pathname), "..");
const MODEL = "gemini-2.5-pro-preview-tts"; // it takes a direction before the line and does not read it aloud (3.8 flash reads it)
const VOICE = "Charon"; // the same voice as the original
const DURATION = 65;
const STARTS = [0.3, 4.2, 9.2, 17.3, 25.8, 33.3, 44.7, 53.2, 60.3];
const GAP = 0.2; // silence left before the next line
const MAX_TEMPO = 1.12;

// `style` is a direction to the voice, sent before the line; `code` names the language (for the record only).
const LANGS: Record<string, { code: string; style: string; lines: string[] }> = {
  "en-in": {
    code: "en-IN",
    style: "Say in a natural Indian English accent, confident, fast-paced ad voiceover",
    lines: [
      "That AI tool you pay for every month? Check what's inside.",
      "It's one of the same three AI models. With a new logo on it.",
      "They rent the AI, put a dashboard on top, and bill you per seat. For something you could have used yourself.",
      "And your team still has to learn that dashboard and click through it. Nobody tells you this. And nobody shows you what's underneath.",
      "Konect has no dashboard. Same AI, and we say so, connected straight to the systems you already run.",
      "And it isn't another tool for your team to fiddle with. It's a managed service. We build it, connect it, and keep it running. Your team just types what they need, and approves what matters.",
      "One price per person, with the AI included. Not a stack of subscriptions, and nearly three times the output from the team you already have.",
      "That's one client's team: five batches per person to fourteen, with ninety percent fewer errors.",
      "Stop paying for wrappers. Konect, by Kwai-koo.",
    ],
  },
  hinglish: {
    code: "hi-IN",
    style: "Say in natural conversational Hinglish, confident, fast-paced ad voiceover",
    lines: [
      "Jis AI tool ke liye har mahine pay karte ho? Check karo, andar kya hai.",
      "Wahi teen AI models mein se ek. Bas upar naya logo.",
      "Woh AI rent karte hain, upar ek dashboard lagaate hain, aur aapko per seat bill karte hain. Us cheez ke liye, jo aap khud use kar sakte the.",
      "Aur aapki team ko phir bhi woh dashboard seekhna padta hai, click karte rehna padta hai. Yeh koi nahi bataata. Aur andar kya hai, koi nahi dikhaata.",
      "Konect mein koi dashboard nahi. Wahi AI, aur hum saaf bolte hain, seedha aapke existing systems se connected.",
      "Aur yeh aapki team ke liye ek aur tool nahi hai. Yeh ek managed service hai. Hum banaate hain, connect karte hain, aur chaalu rakhte hain. Aapki team bas type karti hai jo chahiye, aur approve karti hai jo zaroori hai.",
      "Har person ka ek price, AI included. Subscriptions ka dher nahi, aur usi team se lagbhag teen guna output.",
      "Yeh ek client ki team hai: har person paanch batches se chaudah, aur ninety percent kam errors.",
      "Wrappers ke liye pay karna band karo. Konect, by Kwai-koo.",
    ],
  },
};

const [cmd, lang, ...rest] = process.argv.slice(2);
const L = LANGS[lang];
if (!L) throw new Error(`language: one of ${Object.keys(LANGS).join(", ")}`);
const dir = join(VIDEO, "assets", "konect", `vo-${lang}`);
const file = (i: number) => join(dir, `${String(i + 1).padStart(2, "0")}.flac`);
const slot = (i: number) => (i + 1 < STARTS.length ? STARTS[i + 1] : DURATION - 0.6) - STARTS[i] - GAP;
const ff = (args: string[], input?: Buffer) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", ...args], { input, maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().slice(-600)}`);
};
/** The spoken length of a line: the file with the silence at both ends ignored. */
function spoken(i: number) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", file(i), "-af", "silencedetect=noise=-40dB:d=0.15", "-f", "null", "-"], { encoding: "utf8" });
  const dur = Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr)!.slice(1).reduce((a, v) => a * 60 + Number(v), 0));
  const ends = [...r.stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const starts = [...r.stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const head = starts[0] !== undefined && starts[0] < 0.05 && ends[0] !== undefined ? ends[0] : 0;
  const tail = starts.length > ends.length ? starts[starts.length - 1] : dur; // a silence that runs to the end
  return { head, tail, len: tail - head };
}

if (cmd === "voice") {
  const key = process.env.GEMINI_API_KEY ?? process.env.GEMINI_API;
  if (!key) throw new Error("set GEMINI_API_KEY");
  const only = rest.includes("--only") ? rest[rest.indexOf("--only") + 1].split(",").map(Number) : [];
  mkdirSync(dir, { recursive: true });
  await Promise.all(
    L.lines.map(async (text, i) => {
      if (only.length && !only.includes(i + 1)) return;
      for (let tries = 0; ; tries++) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
          method: "POST",
          headers: { "x-goog-api-key": key, "content-type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${L.style}: ${text}` }] }],
            generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
          }),
        });
        if (!res.ok) {
          if (tries < 3) continue;
          throw new Error(`line ${i + 1}: ${res.status} ${(await res.text()).slice(0, 300)}`);
        }
        const part = (await res.json()).candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (!part) {
          if (tries < 3) continue;
          throw new Error(`line ${i + 1}: no audio returned`);
        }
        const raw = part.mimeType.includes("wav") ? [] : ["-f", "s16le", "-ar", "24000", "-ac", "1"];
        ff(["-v", "error", "-y", ...raw, "-i", "-", "-ac", "1", file(i)], Buffer.from(part.data, "base64"));
        console.log(`line ${i + 1} → ${file(i)}`);
        break;
      }
    }),
  );
}

if (cmd === "fit" || cmd === "voice" || cmd === "mix") {
  for (let i = 0; i < L.lines.length; i++) {
    if (!existsSync(file(i))) continue;
    const s = spoken(i), t = s.len / slot(i);
    console.log(`line ${i + 1}: spoken ${s.len.toFixed(2)} s, slot ${slot(i).toFixed(2)} s, tempo ${Math.max(1, t).toFixed(3)}${t > MAX_TEMPO ? "  TOO LONG" : ""}`);
  }
}

if (cmd === "mix") {
  const src = rest[0];
  if (!src || !existsSync(src)) throw new Error("mix <lang> <picture.mp4>");
  const inputs = ["-i", src, ...L.lines.flatMap((_, i) => ["-i", file(i)])];
  // each line: its own silence trimmed, sped up if it overruns its slot, then placed on the original line's start
  const placed = L.lines.map((_, i) => {
    const s = spoken(i), tempo = Math.min(MAX_TEMPO, Math.max(1, s.len / slot(i)));
    return `[${i + 1}:a]atrim=${s.head.toFixed(3)}:${s.tail.toFixed(3)},asetpts=PTS-STARTPTS,atempo=${tempo.toFixed(4)},aresample=48000,adelay=${Math.round(STARTS[i] * 1000)}:all=1[v${i}]`;
  });
  const n = L.lines.length;
  // the same mix as konect-audio.ts: compressed voice, the music ducked under it and faded at the end
  const graph =
    `${placed.join(";")};${L.lines.map((_, i) => `[v${i}]`).join("")}amix=inputs=${n}:normalize=0,acompressor=threshold=-18dB:ratio=3:attack=5:release=120:makeup=2,apad=whole_dur=${DURATION}[voice]` +
    `;[voice]asplit[vo][key];[${n + 1}:a]aresample=48000,atrim=0:${DURATION},volume=0.5,afade=t=in:d=0.4,afade=t=out:st=${DURATION - 1.6}:d=1.6[m];[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];[vo][duck]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]`;
  const dest = join(VIDEO, "out", "final", `konect-ad-${lang}.mp4`);
  ff(["-v", "error", "-y", ...inputs, "-i", join(VIDEO, "assets", "konect", "music.mp3"), "-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", String(DURATION), "-movflags", "+faststart", dest]);
  console.log(`wrote ${dest}`);
}
