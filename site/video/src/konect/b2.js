// 4.94 – 9.66 s. "It's one of the same three AI models. With a new logo on it."
// S5 4.94–7.17  Cut on "same" to the row: the plain chat beside four more made-up products, each a tall sticker
//               in its own colour with its own moving picture. "Same AI." above.
// S6 7.17–8.30  Cut in on "With": on "new logo" the four skins peel in quick succession, taking their pictures
//               with them. "New logo." pushes "Same AI." aside.
// S7 8.30–      Pull back: five identical chats. At H2 the line splits apart (b3 takes the chats on).
import { lerp, prog, put, setStyle } from "../lib.js";
import { C, F, SIZES, box, inOut, jolt, lockup, peeler, rise, riseEase, zoom } from "./kit.js";
import { at } from "./cues.js";
import { H2 } from "./shots.js";
import { BAND, ROW, WRAPPERS, plain, skin, slotX } from "./ui.js";

export const name = "b2";
export const from = 4.94;
export const to = H2 + 0.45;

const CUT_IN = 7.17; // "With"
const PULL = 8.3;
const PEEL_DUR = 0.44;
const BADGES = () => [at(2, "three"), at(2, "three") + 0.24, at(2, "AI") - F, at(2, "AI") + 0.22];

let row, bands, replies, line, shift;

export function init(root) {
  row = box(root, "k-world", 0, 0);
  row.style.transformOrigin = "960px 600px";
  replies = [];
  bands = WRAPPERS.map((p, i) => {
    replies.push(plain(row, { x: slotX(i), y: ROW.y }).querySelector(".k-reply span"));
    if (i === 0) return null; // Sales AI was peeled in b1
    return skin(row, p, { x: slotX(i), y: ROW.y, sizes: SIZES, offset: 1.3 * i });
  });
  // the flaps go above every band, so a peeling skin passes over its neighbour
  const flaps = box(row, "k-world", 0, 0);
  bands.forEach((b, i) => {
    if (b) b.set = peeler(b.face, BAND.w, BAND.h, { layer: flaps, x: slotX(i), y: ROW.y });
  });
  line = lockup(root, "Same AI. New logo.", { size: 88, color: C.paper, x: 960, y: 128, align: "center" });
  // until "New logo." arrives, "Same AI." is centred on its own
  const last = line.words[1].mask;
  shift = (line.width() - (last.offsetLeft + last.offsetWidth)) / 2;
}

export function render(t) {
  const peels = [at(2, "new") - 3 * F, at(2, "logo") - 3 * F, at(2, "logo") + 0.18, at(2, "on") - 2 * F];

  // camera: creeps in; cut in on "With"; pulls back to the whole row
  let s;
  if (t < CUT_IN) s = zoom(1, 1.03, prog(t, from, CUT_IN));
  else if (t < PULL) s = zoom(1.2, 1.17, prog(t, CUT_IN, PULL));
  else s = zoom(1.17, 1, inOut(prog(t, PULL, 9.05)));

  bands.forEach((b, i) => {
    if (!b) return;
    b.pic.frame(t);
    const a = peels[i - 1];
    // each product slaps its "AI-powered" badge on as the voice says "three AI models"; it pops off and drops
    // just before its skin goes
    const on = BADGES()[i - 1];
    const land = t < on ? 0 : t < on + 4 * F ? lerp(1.6, 1, ((t - on) / (4 * F)) ** 2) : 1;
    const pop = prog(t, a - 4 * F, a + 8 * F);
    put(b.badge, { o: land && pop < 1 ? 1 : 0, s: land || 1, x: -pop * 50, y: -40 * Math.sin(Math.PI * Math.min(1, pop * 2)) + Math.max(0, pop - 0.3) ** 2 * 900, rz: -8 - pop * 70 });
    // each skin peels from its top-left corner past the bottom-right, fast
    const go = inOut(prog(t, a, a + PEEL_DUR));
    b.set([0, 0], go > 0 ? [lerp(0, BAND.w * 3.3, go), lerp(0, BAND.h * 2.5, go)] : [0, 0]);
  });
  // the row knocks a little as each skin tears away
  put(row, { s, y: peels.reduce((y, a) => y + jolt(t, a + 3 * F, 4), 0) });

  // the identical replies are marked in all five chats at once
  const mark = prog(t, 8.42, 8.9);
  replies.forEach((r) => setStyle(r, "background-size", `${(mark * 100).toFixed(2)}% 100%`));

  // "Same" is said on the cut; the rest rises on the words; "Same AI." moves over as "New logo." arrives
  rise(line, t, [from, at(2, "AI") - 2 * F, at(2, "new") - 2 * F, at(2, "logo") - 2 * F]);
  const over = riseEase(prog(t, at(2, "new") - 2 * F, at(2, "new") + 10 * F));
  put(line.el, { x: shift * (1 - over) });
  // H2: the line splits apart as the chats begin to sweep together
  const out = prog(t, H2 - 0.12, H2 + 0.25) ** 2;
  line.words.forEach((w, i) => put(w.mask, { x: (i < 2 ? -1 : 1) * out * 700 }));
}
