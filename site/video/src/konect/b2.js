// 5.6 – 9.4 s. "With a new logo on it." Cut to paper: the plain chat, and beside it four more made-up products,
// each with its own colour and moving picture. They peel in quick succession and tear their pictures away:
// five identical chats. Then the chats sweep together for the receipt (H2, carried on in b3).
import { lerp, prog, put } from "../lib.js";
import { C, F, SIZES, field, inOut, jolt, lockup, peeler, rise, zoom } from "./kit.js";
import { at } from "./cues.js";
import { H2 } from "./shots.js";
import { WRAPPERS, plainChat, wrapper } from "./ui.js";

export const name = "b2";
export const from = 5.6;
export const to = H2 + 0.45;

export const ROW = { w: 312, h: 440, gap: 30, y: 400 };
export const slotX = (i) => 120 + i * (ROW.w + ROW.gap);
const PEELS = [7.11, 7.36, 7.61, 7.86]; // one per eighth note of the music, on "new logo"

let row, stickers, line;

export function init(root) {
  field(root, C.paper);
  row = root.appendChild(document.createElement("div"));
  row.style.position = "absolute";
  row.style.transformOrigin = "960px 620px";
  stickers = WRAPPERS.map((p, i) => {
    const x = slotX(i);
    plainChat(row, { x, y: ROW.y, w: ROW.w, h: ROW.h, model: i % 3 });
    if (i === 0) return null; // the first one was already peeled, in b1
    const s = wrapper(row, p, { x, y: ROW.y, w: ROW.w, h: ROW.h, sizes: SIZES, start: 0 });
    return { ...s, set: peeler(s.face, ROW.w, ROW.h, { offset: [-8, 10] }) };
  });
  line = lockup(root, "Same AI. New logo.", { size: 88, color: C.ink, x: 960, y: 150, align: "center" });
}

export function render(t) {
  // the row creeps closer the whole time
  // a cut in on the first peel, then a pull back to the framing b3 picks up at H2
  const cutIn = t < PEELS[0] ? 1 : zoom(1.22, 1, inOut(prog(t, PEELS[0], 9.0)));
  put(row, { s: zoom(1, 1.035, prog(t, from, H2)) * cutIn });
  stickers.forEach((s, k) => {
    if (!s) return;
    s.pic.frame(t);
    const a = PEELS[k - 1];
    const p = inOut(prog(t, a, a + 0.36));
    // each peel pulls the top-right corner past the bottom-left, fast
    s.set([ROW.w, 0], p > 0 ? [lerp(ROW.w - 1, -1.6 * ROW.w, p), lerp(1, 2.3 * ROW.h, p)] : [ROW.w, 0]);
    put(s.badge, { o: p < 0.35 ? 1 : 0, y: jolt(t, a, -6) });
  });
  // "Same" was said before the cut: it is already there; the rest rises on the words
  rise(line, t, [from - 1, at(2, "AI"), at(2, "new") - 2 * F, at(2, "logo") - 2 * F]);
  // H2: the line splits apart as the chats begin to sweep together
  const out = prog(t, H2 - 0.12, H2 + 0.25) ** 2;
  line.words.forEach((w, i) => put(w.mask, { x: (i < 2 ? -1 : 1) * out * 700 }));
  void C;
}
