import { ask, audioPart } from "./gem.ts";
import { EN_IN, HINGLISH, say } from "./lines.ts";
const ORIG = [...EN_IN]; ORIG[5] = ORIG[5].replace("figure out", "fiddle with"); ORIG[6] = ORIG[6].replace("from the same team", "from the team you already have");
const sets: [string, string[]][] = [["mixes/v2-en-in.wav", EN_IN], ["mixes/v2-hinglish.wav", HINGLISH], ["mixes/v2-en.wav", ORIG], ["mixes/v2-en-in-female.wav", EN_IN], ["mixes/v2-hinglish-female.wav", HINGLISH]];
await Promise.all(sets.map(async ([f, lines]) => {
  const script = lines.map(say).join(" ");
  const q = `This is the full soundtrack of a 65-second advert: a voiceover over music. The intended voiceover script is:\n"${script}"\n\nListen carefully and reply with JSON only: {"heard": "the voiceover exactly as spoken, romanised", "missing_or_wrong_words": ["each scripted word or phrase that is missing, replaced, garbled or cut off, with the time"], "hard_to_hear": ["moments where the music masks the voice, with the time; or empty"], "music_too_loud": true/false, "music_too_quiet": true/false, "voice_accent": "...", "voice_naturalness": 1-10, "mix_quality": 1-10, "audible_glitches": "clicks, cut-offs, sudden level jumps with times; or 'none'"}`;
  for (const m of ["gemini-2.5-pro", "gemini-pro-latest"]) {
    try { let r = JSON.parse(await ask(m, [{ text: q }, audioPart(f, true)], true, 0)); if (Array.isArray(r)) r = r[0]; console.log(JSON.stringify({ f, m, ...r, heard: undefined })); }
    catch (e) { console.log(JSON.stringify({ f, m, fail: String(e).slice(0, 120) })); }
  }
}));
