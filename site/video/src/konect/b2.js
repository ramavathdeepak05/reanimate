// 4.93 – 9.21 s (frames f148–f276). "It's one of the same three AI models. With a new logo on it."
// S5 f148–224  Cut on "same" to ink: the bare chat alone, on the same pixels it had on the table. On each beat a
//              different product's skin (its own moving picture, its own logo) is slapped onto it and torn off.
//              "Same AI." at the right; an outline arrow points at the chat, a mark at its tail turning into each
//              product's mark and back to the chat's square.
// S6 f225–276  Cut on the beat back to the table: the plain sheet where the pane was, the chat on the same pixels.
//              Logos flick through its header ("a new logo"), the last landing on "on"; the reply is marked; the
//              last logo peels off. The line leaves and ink wipes over the table: the plain chat card, alone on
//              ink, is what beat 3 takes on.
import { clamp, lerp, put, setStyle } from "../lib.js";
import { C, box, field, fprog, frame, inQuad, jolt, lockup, mark, outCubic, outQuad, outQuint, outlineArrow, peeler2, settle, slap, snapEase, wipeEase } from "./kit.js";
import { caret } from "./b1.js";
import { CHAT_RECT, H2 } from "./shots.js";
import { O6, table } from "./table.js";
import { PRODUCTS, frostCard, logoPill, plainChat2, skin2 } from "./ui.js";

export const name = "b2";
export const from = 148 / 30;
export const to = H2;

// one skin a beat (5.212, 5.784, 6.355, 6.927 s): slapped down 2 frames before the beat so it lands on it, held,
// torn off toward the left in 7 frames; the bare chat shows for 3 frames between skins
const SKINS = [
  { key: "support", slap: 155, land: 157, tear: 162, corner: "br" },
  { key: "hr", slap: 172, land: 174, tear: 179, corner: "tr" },
  { key: "finance", slap: 189, land: 191, tear: 196, corner: "br" },
  { key: "ops", slap: 206, land: 208, tear: 216, corner: "tr" },
];
// S6: a new logo every 3 frames; Ops AI lands on "on" (f239)
const FLICK = [["sales", 226], ["support", 229], ["hr", 232], ["finance", 235], ["ops", 238]];

let t6, card6, ink, stage, inkPanel, chat, pills, pillPeel, skins, flaps, sameLine, newLine, arrow, sel, marks;
// round 4, S5: the chat lies on its product's own flat field (x 0-1100); the ink column (x 1100-1920) holds the
// arrow, the mark and the line. The field is the last product to arrive: Sales AI's violet on the cut, then each
// skin's hue from the frame it is slapped down (f155, f172, f189, f206), so the field flips on the music.
const SEAM5 = 1100;
const fieldHue = (f) => SKINS.reduce((h, s) => (f >= s.slap ? PRODUCTS[s.key].hue : h), PRODUCTS.sales.hue);

export function init(root) {
  const [cx, cy] = CHAT_RECT;
  // round 4, S6: the table framed from O6 (the woman out of frame); no big sheet: the chat's own card lies on the
  // table as frosted glass, on the same pixels (CHAT_RECT)
  t6 = table(root, { glass: false, chat: false, sheet: false });
  t6.camera(1, O6[0], O6[1]);
  card6 = frostCard(t6.world, "r4-card6", { x: O6[0] + cx, y: O6[1] + cy, w: 880, h: 660, veil: 0.4 });
  ink = field(root, C.ink);
  stage = box(root, "k3-box", 0, 0, SEAM5, 1080);
  inkPanel = box(root, "k3-box", 1240, 0, 680, 1080);
  inkPanel.style.background = C.ink;
  chat = plainChat2(root, { x: cx, y: cy, backing: "card" });
  pills = FLICK.map(([k]) => {
    const p = logoPill(chat.el, k);
    p._w = p.offsetWidth;
    Object.assign(p.style, { left: `${832 - p._w}px`, top: "32px" });
    return p;
  });
  const ops = pills[4];
  pillPeel = peeler2(ops, ops._w, 48, { layer: chat.el, x: 832 - ops._w, y: 32, back: C.paper, edge: "rgb(10 10 10 / 0.12)", edgeW: 1, light: [-0.7, 0.7], margin: 2, r: [6, 14], castO: [3, 5], castB: [3, 4], alpha: 0.2, stiff: 0.75, foot: [4, 0.16] });
  skins = SKINS.map((s) => ({ ...s, ...skin2(root, s.key, { x: cx, y: cy }) }));
  flaps = box(root, "k3-box", 0, 0);
  // round 4: a stiff sheet with a neutral rim (no product-hue edge)
  for (const s of skins) s.peel = peeler2(s.el, 880, 660, { layer: flaps, x: cx, y: cy, back: C.paper, edge: "rgb(255 255 255 / 0.9)", edgeW: 1.5, light: [0.6, 0.8], margin: 1.6, stiff: 0.75, castO: [10, 30], castB: [6, 14], alpha: 0.3, foot: [10, 0.22] });
  sameLine = lockup(root, "Same AI.", { size: 96, color: C.paper, x: 1320, y: 488 - 0.81 * 96 });
  newLine = lockup(root, "New logo.", { size: 96, color: C.paper, x: 1320, y: 596 - 0.81 * 96 });
  arrow = outlineArrow(root, 1128, 455);
  sel = box(root, "k3-sel", 1272, 443, 24, 24);
  marks = { plain: mark("plain", 24, C.paper) };
  for (const [k, p] of Object.entries(PRODUCTS)) marks[k] = mark(k, 24, p.hue);
}

export function render(t) {
  const f = frame(t);
  const s6 = f >= 225;

  // ---- S6's table, its ink column and, at the end, the ink wipe; S5's ink field ----
  setStyle(t6.world, "visibility", s6 ? "visible" : "hidden");
  if (s6) {
    t6.frame(Math.round(f) - 121); // source n340–391: clear of the late face at n395
    card6.frame(Math.round(f) - 121);
  }
  put(ink, { o: s6 ? 0 : 1 });
  setStyle(stage, "visibility", s6 ? "hidden" : "visible");
  setStyle(stage, "background", fieldHue(f));
  // S6: the column opens from S5's seam to 1240 (f225-231), then ink wipes back over the table (f270-276)
  const L = (SEAM5 + (1240 - SEAM5) * outCubic(fprog(t, 225, 231))) * (1 - wipeEase(fprog(t, 270, 276)));
  setStyle(inkPanel, "visibility", s6 ? "visible" : "hidden");
  setStyle(inkPanel, "left", `${L.toFixed(1)}px`);
  setStyle(inkPanel, "width", `${(1920 - L).toFixed(1)}px`);

  // ---- the chat: a paper card in S5; on the sheet in S6, where the ink wipe lays its paper card in under it ----
  const jy = s6 ? 0 : SKINS.reduce((a, s) => a + jolt(t, s.land / 30, 4), 0);
  chat.card(!s6 ? 0 : f < 270 ? 880 : Math.max(0, L - CHAT_RECT[0]));
  put(chat.el, { y: jy });
  caret(chat, f);
  setStyle(chat.reply, "background-size", `${(clamp((f - 244) / 14) * 100).toFixed(2)}% 100%`);

  // ---- S5: the skins ----
  put(flaps, { y: jy });
  for (const s of skins) {
    const sc = slap(t, s.slap, 1.04, s.land - s.slap); // 1.04 x 0.961 of the clip's frame: never above 100%
    const u = f - s.tear;
    const on = sc != null && u < 7 && !s6;
    put(s.el, { o: on ? 1 : 0, s: sc ?? 1, y: jy });
    const corner = s.corner === "br" ? [880, 660] : [880, 0];
    if (!on) {
      s.peel(corner, corner);
      continue;
    }
    s.frame(Math.round(f) - s.slap);
    const sp = clamp((f - s.slap) / (s.land - s.slap));
    setStyle(s.el, "box-shadow", `0 ${lerp(16, 3, sp).toFixed(1)}px ${lerp(30, 8, sp).toFixed(1)}px rgb(0 0 0 / ${lerp(0.3, 0.2, sp).toFixed(3)})`); // round 4: lighter on a hue field
    const n = s.corner === "br" ? [-0.8, -0.6] : [-0.8, 0.6];
    let d = 0, rel;
    if (u >= 0) {
      // round 4: lift 150 px in 1 f, pull the stiff sheet across in 3 f, then throw it off to the left in 3 f
      d = u < 1 ? 150 * outQuad(u) : u < 4 ? 150 + 2090 * inQuad((u - 1) / 3) : 2240;
      if (u > 4) rel = { q: inQuad((u - 4) / 3), dx: -900, dy: s.corner === "br" ? -220 : 220, rot: s.corner === "br" ? -10 : 10, sc: 1.08 };
    }
    s.peel(corner, [corner[0] + n[0] * d, corner[1] + n[1] * d], rel);
  }

  // ---- the arrow, pointing at the chat, and the mark at its tail ----
  const drawn = outQuint(fprog(t, 150, 156)) * (1 - fprog(t, 219, 222));
  arrow.draw(drawn);
  put(arrow.el, { o: s6 ? 0 : 1, x: -jy });
  let cur = "plain", since = 150;
  for (const s of SKINS) {
    if (f >= s.slap) (cur = s.key), (since = s.slap);
    if (f >= s.tear + 7) (cur = "plain"), (since = s.tear + 7);
  }
  if (sel._k !== cur) {
    sel.innerHTML = marks[cur];
    sel._k = cur;
  }
  put(sel, { o: f >= 150 && f < 221 ? 1 : 0, s: cur === "plain" ? 1 : 0.6 + 0.4 * snapEase(fprog(t, since, since + 5)), x: -jy });

  // ---- the line: "Same" on the cut, "AI." on "AI"; "New logo." on its words; it leaves to the right at the end ----
  settle(sameLine, t, [148, 175]);
  settle(newLine, t, [219, 224]);
  const out = inQuad(fprog(t, 267, 275));
  put(sameLine.el, { x: 700 * out });
  put(newLine.el, { x: 700 * out });

  // ---- S6: the logo flick in the chat's header, then the last logo peels off ----
  let active = -1;
  FLICK.forEach(([, a], i) => {
    if (s6 && f >= a) active = i;
  });
  pills.forEach((p, i) => {
    const sc = i === active ? slap(t, FLICK[i][1], 1.08, 2) : null;
    put(p, { o: sc == null || f >= 263 ? 0 : 1, s: sc ?? 1 });
  });
  const ops = pills[4];
  if (f >= 256 && f < 263) {
    const diag = Math.hypot(ops._w, 48);
    const d = 2.4 * diag * fprog(t, 256, 262) ** 1.7;
    pillPeel([0, 0], [(ops._w / diag) * d, (48 / diag) * d]);
  } else pillPeel([0, 0], [0, 0]);
}
