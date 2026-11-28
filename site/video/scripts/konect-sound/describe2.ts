import { ask, audioPart } from "./gem.ts";
const files = process.argv.slice(2);
const q = `Listen to this 65-second instrumental music track and describe it as a music critic would. Reply with JSON only: {"genre": "...", "mood": "...", "instruments": "...", "vocals": true if any singing, voice, chant or spoken word is audible, "what_happens": "a short timeline", "problems": "any audible glitch, jump, click, cut-off, tempo stumble, distortion or muddiness with its time; or 'none'", "generic": 1-10 (10 = sounds like anonymous royalty-free library music; 1 = sounds like a distinctive record by real artists), "production": 1-10 (mix clarity, punch, polish), "ending": "natural" or "abrupt" or "fade"}`;
await Promise.all(files.map(async (f) => {
  for (const m of ["gemini-2.5-pro", "gemini-pro-latest"]) {
    try { let r = JSON.parse(await ask(m, [{ text: q }, audioPart(f, true)], true, 0.2)); if (Array.isArray(r)) r = r[0]; console.log(JSON.stringify({ f: f.split("/").pop(), m, ...r })); }
    catch (e) { console.log(JSON.stringify({ f: f.split("/").pop(), m, fail: String(e).slice(0, 100) })); }
  }
}));
