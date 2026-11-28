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
if (import.meta.main) {
  const [voice, out, style, ...t] = process.argv.slice(2);
  console.log(await speak(voice, t.join(" "), style === "-" ? null : style, out));
}
