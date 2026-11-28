// Small helpers for Gemini text and listening calls (generateContent).
const key = process.env.GEMINI_API_KEY ?? process.env.GEMINI_API!;
export async function ask(model: string, parts: any[], json = false, temperature?: number): Promise<string> {
  const body: any = { contents: [{ parts }], generationConfig: {} };
  if (json) body.generationConfig.responseMimeType = "application/json";
  if (temperature !== undefined) body.generationConfig.temperature = temperature;
  for (let tries = 0; ; tries++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "x-goog-api-key": key, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j: any = await res.json().catch(() => ({}));
    const text = j.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("");
    if (res.ok && text) return text;
    if (tries >= 3) throw new Error(`${model}: ${res.status} ${JSON.stringify(j).slice(0, 300)}`);
  }
}
/** An audio file as an inline part (converted to 16-bit mono 24 kHz WAV, or MP3 for long clips). */
export function audioPart(file: string, mp3 = false) {
  const args = mp3 ? ["-ac", "2", "-b:a", "128k", "-f", "mp3"] : ["-ac", "1", "-ar", "24000", "-f", "wav"];
  const r = Bun.spawnSync(["ffmpeg", "-v", "error", "-i", file, "-vn", ...args, "-"]);
  return { inlineData: { mimeType: mp3 ? "audio/mpeg" : "audio/wav", data: Buffer.from(r.stdout).toString("base64") } };
}
