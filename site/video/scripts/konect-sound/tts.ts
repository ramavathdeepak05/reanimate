// Speak one line with Gemini 3.8 Flash TTS through the Interactions API.
//   bun tts.ts <voice> <out.wav> <style or -> <text>
// The style goes in a speech_metadata annotation, so it directs the read and is never spoken.
const key = process.env.GEMINI_API_KEY ?? process.env.GEMINI_API!;
export async function speak(voice: string, text: string, style: string | null, out: string, model = "gemini-3.8-flash-tts") {
  const item: any = { type: "text", text };
  if (style) item.annotations = [{ type: "speech_metadata", style }];
  const body = { model, input: [item], generation_config: { speech_config: [{ voice }] }, response_format: { type: "audio" } };
  for (let tries = 0; ; tries++) {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", { method: "POST", headers: { "x-goog-api-key": key, "Api-Revision": "2026-05-20", "content-type": "application/json" }, body: JSON.stringify(body) });
    const j: any = await res.json().catch(() => ({}));
    const audio = (j.steps ?? []).flatMap((s: any) => s.content ?? []).find((c: any) => c.type === "audio");
    if (res.ok && audio?.data) {
      await Bun.write(out, Buffer.from(audio.data, "base64"));
      return { mime: audio.mime_type, bytes: Buffer.from(audio.data, "base64").length };
    }
    if (tries >= 3) throw new Error(`${voice}: ${res.status} ${JSON.stringify(j).slice(0, 400)}`);
  }
}
/** The original American voice, asked for exactly as the first film's lines were (scripts/konect-audio.ts): the same
 *  model through generateContent, a prebuilt voice, the line and nothing else. Writes a WAV/FLAC by extension. */
export async function speakPlain(voice: string, text: string, out: string, model = "gemini-3.8-flash-tts") {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }),
    });
    const j: any = await res.json().catch(() => ({}));
    const part = j.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (res.ok && part?.data) {
      const raw = part.mimeType.includes("wav") ? [] : ["-f", "s16le", "-ar", "24000", "-ac", "1"];
      const r = Bun.spawnSync(["ffmpeg", "-v", "error", "-y", ...raw, "-i", "-", "-ac", "1", out], { stdin: Buffer.from(part.data, "base64") });
      if (r.exitCode !== 0) throw new Error(`ffmpeg: ${r.stderr.toString().slice(-200)}`);
      return;
    }
    if (tries >= 3) throw new Error(`${voice}: ${res.status} ${JSON.stringify(j).slice(0, 300)}`);
  }
}
if (import.meta.main) {
  const [voice, out, style, ...t] = process.argv.slice(2);
  console.log(await speak(voice, t.join(" "), style === "-" ? null : style, out));
}
