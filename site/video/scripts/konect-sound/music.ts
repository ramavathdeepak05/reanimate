// Generate one instrumental track with Lyria 3.5.   bun music.ts <out.mp3> <prompt-file>
const key = process.env.GEMINI_API_KEY ?? process.env.GEMINI_API!;
const [out, pf] = process.argv.slice(2);
const prompt = await Bun.file(pf).text();
for (let tries = 0; ; tries++) {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/lyria-3.5:generateContent", { method: "POST", headers: { "x-goog-api-key": key, "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
  const j: any = await res.json().catch(() => ({}));
  const parts = j.candidates?.[0]?.content?.parts ?? [];
  const audio = parts.find((p: any) => p.inlineData)?.inlineData;
  if (res.ok && audio) {
    await Bun.write(out, Buffer.from(audio.data, "base64"));
    console.log(out, audio.mimeType, (parts.find((p: any) => p.text)?.text ?? "").replace(/\s+/g, " ").slice(0, 200));
    break;
  }
  if (tries >= 2) { console.log("FAIL", out, res.status, JSON.stringify(j).slice(0, 300)); break; }
}
