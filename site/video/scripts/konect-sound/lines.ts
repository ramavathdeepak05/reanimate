// The voiceover scripts and their time slots.
export const STARTS = [0.3, 4.2, 9.2, 17.3, 25.8, 33.3, 44.7, 53.2, 60.3];
export const SLOTS = [3.7, 4.8, 7.9, 8.3, 7.3, 11.2, 8.3, 6.9, 3.9]; // each line must end 0.2 s before the next starts
export const EN_IN = [
  "That AI tool you pay for every month? Check what's inside.",
  "It's one of the same three AI models. With a new logo on it.",
  "They rent the AI, put a dashboard on top, and bill you per seat. For something you could have used yourself.",
  "And your team still has to learn that dashboard and click through it. Nobody tells you this. And nobody shows you what's underneath.",
  "Konect has no dashboard. Same AI, and we say so, connected straight to the systems you already run.",
  "And it isn't another tool for your team to figure out. It's a managed service. We build it, connect it, and keep it running. Your team just types what they need, and approves what matters.",
  "One price per person, with the AI included. Not a stack of subscriptions, and nearly three times the output from the same team.",
  "That's one client's team: five batches per person to fourteen, with ninety percent fewer errors.",
  "Stop paying for wrappers. Konect, by QUAICU.",
];
// Rewritten after two reviews (script-*.json): one register (aap), business phrases in English, the on-screen phrases kept.
export const HINGLISH = [
  "Har mahine jis AI tool ke liye pay karte hain? Check what's inside.",
  "Wahi teen AI models mein se ek. Same AI, bas new logo.",
  "They rent it, rebrand it, aur per seat bill karte hain. Us cheez ke liye, jo aap khud use kar sakte the.",
  "Phir bhi team ko woh dashboard seekhna padta hai, click karte rehna padta hai. Yeh koi nahi batata. And nobody shows you what's underneath.",
  "Konect mein koi dashboard nahi. Same AI, and we say so. Seedha aapke existing systems se connected.",
  "Yeh team ke liye ek aur tool nahi hai. It's a managed service. Hum build karte hain, connect karte hain, aur run karte hain. Team bas type karti hai jo chahiye, and approves what matters.",
  "One price per person, AI included. Subscriptions ka dher nahi, aur usi team se nearly three times the output.",
  "Ek client ki team: per person five se fourteen batches, with ninety percent fewer errors.",
  "Stop paying for wrappers. Konect, by QUAICU.",
];
// how the brand names are spelled for the voice
export const say = (t: string) => t.replace(/Konect/g, "Connect").replace(/QUAICU/g, "Kwai-koo");
export const STYLE = "Voiceover for a premium B2B technology brand film. Confident, warm and knowing, slightly wry; conversational, like a founder telling a peer something true. Crisp and brisk, with a clear lift on the key words. Not an announcer, not a salesperson.";

// ---------- the 44-second cut (src/konect/cuts.js short45) ----------
// Shorter lines for the same nine beats. Line 3 is four short sentences so the voice pauses where the three stamps
// and the seal land. `anchors` ties a spoken word (first match in the line) to an on-screen moment (a key of
// cut.json's `words`, from scripts/konect-cut.ts): place.py starts each line so those words meet their pictures.
export const CUT45 = {
  en: [
    "That AI tool you pay for every month? Check what's inside.",
    "Same three AI models. New logo.",
    "They rent it. Rebrand it. And bill you. Per seat.",
    "And nobody shows you what's underneath.",
    "Konect has no dashboard. Same AI, connected straight to the systems you already run.",
    "It's a managed service. We build it and keep it running. Your team types what they need, and approves what matters.",
    "One price per person, with the AI included. And nearly three times the output.",
    "One client's team: five batches per person to fourteen, with ninety percent fewer errors.",
    "Stop paying for wrappers. Konect, by QUAICU.",
  ],
  hi: [
    // after two copy reviews (audio2/script45-*.json): shorter Hindi, the on-screen English kept
    "Aapka woh monthly AI tool? Check what's inside.",
    "Same AI models. Bas, new logo.",
    "They rent it. Rebrand it. Aapko bill karte hain. Per seat.",
    "And nobody shows you what's underneath.",
    "Konect mein dashboard nahi. Same AI, seedha aapke systems se connected.",
    "Yeh managed service hai. Hum build aur run karte hain. Team type karti hai, and approves what matters.",
    "One price per person, AI included. Aur nearly three times the output.",
    "Ek client ki team: five batches per person se fourteen, with ninety percent fewer errors.",
    "Stop paying for wrappers. Konect, by QUAICU.",
  ],
  anchors: {
    en: [
      [["check", "Check"], ["inside", "inside."]],
      [["same", "Same"], ["new", "New"]],
      [["rent", "Rent it. (lands)"], ["rebrand", "Rebrand it. (lands)"], ["bill", "Bill you. (lands)"], ["per", "PER SEAT seal (lands)"]],
      [["nobody", "Nobody"], ["shows", "shows"], ["underneath", "underneath."]],
      [["connect", "Konect card (slap)"], ["connected", "All of this"]],
      [["managed", "Managed"], ["approves", "Approved (the tap)"]],
      [["one", "One"], ["included", "included."], ["nearly", "Nearly"], ["three", "3x"], ["output", "output."]],
      [["five", "5"], ["fourteen", "14"], ["ninety", "90%"], ["fewer", "fewer"], ["errors", "errors"]],
      [["stop", "Stop"], ["wrappers", "wrappers."], ["connect", "Konect logo"], ["by", "BY QUAICU"]],
    ],
    hi: [
      [["check", "Check"], ["inside", "inside."]],
      [["same", "Same"], ["new", "New"]],
      [["rent", "Rent it. (lands)"], ["rebrand", "Rebrand it. (lands)"], ["bill", "Bill you. (lands)"], ["per", "PER SEAT seal (lands)"]],
      [["nobody", "Nobody"], ["shows", "shows"], ["underneath", "underneath."]],
      [["connect", "Konect card (slap)"], ["seedha", "All of this"]],
      [["managed", "Managed"], ["approves", "Approved (the tap)"]],
      [["one", "One"], ["included", "included."], ["nearly", "Nearly"], ["three", "3x"], ["output", "output."]],
      [["five", "5"], ["fourteen", "14"], ["ninety", "90%"], ["fewer", "fewer"], ["errors", "errors"]],
      [["stop", "Stop"], ["wrappers", "wrappers."], ["connect", "Konect logo"], ["by", "BY QUAICU"]],
    ],
  },
};
