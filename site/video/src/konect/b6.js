// 32.07 – 43.50 s (f963–f1304). "And it isn't another tool for your team to fiddle with. It's a managed service. We
// build it, connect it, and keep it running. Your team just types what they need, and approves what matters."
// (spec-r4.md §8.5: design-b6 S3–S4 binding, S1 and the start of S2 rewritten for the beside staging)
// S1 f963–1047  H5: b5's last frame, redrawn. On the downbeat a green panel wipes in from the left over the tile and
//               the line; the chat card's composer lifts out of it and lands at hero size on the green; the pill slaps
//               in; "Send the batch #402 invoice" types (f1003–f1055); on "tool" the emptied card drops away.
// S2 f1048–1087 Cut on the beat (and "your") in the paper column: the card → the r4-type tile. On "with." the message
//               is sent: the key dips, the text lifts away, the placeholder comes back.
// S3 f1088–1210 On "It's" the panel slides right by 760 px (f1086–f1095); the r4-build tile comes in on paper at the
//               left; "Managed for you."; the empty composer becomes the reply card: first its header and the working
//               mark, then it builds downward, row by row, on "We build it, connect it, and keep it running."
// S4 f1211–1304 Cut inside the tile to r4-tap; a slow push on the card; the quote is marked on "types"; the real
//               finger touches its phone on f1262 (r4-tap k51) and on f1263 the Approve key sinks; "Approved by you.";
//               the tag flips to Sent; the card lifts to CARD_H6 (shots.js), where b7 takes it.
import { el, lerp, put, setSrc, setStyle } from "../lib.js";
import { C, baseTop, box, caretOn, field, fprog, frame, inOut, inQuad, jolt, label, lockup, outCubic, rise, settle, slap, tile, typedChars, wipeEase, zoom } from "./kit.js";
import { line5 } from "./b5.js";
import { CARD_H6, H5, H6 } from "./shots.js";
import { chat5, replyCard } from "./ui.js";

export const name = "b6";
export const from = H5;
export const to = H6;

const ICON = "assets/konect/icon.png";
const TEXT = "Send the batch #402 invoice";
const CARD = [CARD_H6.x, CARD_H6.y, CARD_H6.w, CARD_H6.h]; // CARD_RECT (840, 360) 960×600
const CC = [CARD[0] + CARD[2] / 2, CARD[1] + CARD[3] / 2]; // its centre (1320, 660): the lift's
const KEY = [1315, 882]; // the Approve key's centre: the push's
const SLIDE = 760; // S2 → S3: the panel and everything on it move right by 760·q
const CONTACT = 1262; // r4-tap k51: the real fingertip touches the glass (coordinator ruling)
const PRESS = CONTACT + 1; // the drawn key changes state one frame later

/**
 * The hero composer (b6-local; design-b6 §4.1–4.2): a paper box with the placeholder, the typed text (every character
 * laid out from the start, so "invoice" wraps once and never jumps), the 5×84 caret and the send key with its paper
 * up-arrow (the mock's, drawn at 104 px and scaled with the key). `at[i]`: where the caret sits after character i.
 */
function composer(parent) {
  const e = box(parent, "b6-comp", 0, 0, 1000, 336);
  const ph = box(e, "b6-ph", 56, 50, null, null, "Ask for what you need");
  const txt = box(e, "b6-txt", 56, 50, 800, null);
  const chars = [...TEXT].map((c) => el("span", "", txt, c));
  const caret = box(e, "b6-caret", 56, 50, 5, 84);
  const key = box(e, "b6-key", 0, 0, 104, 104);
  const arrow = box(key, "b6-arrow", 0, 0, 104, 104);
  // the mock's inline caret (5×84, 4 px after the text, vertical-align −12 px), measured once against a character
  const probe = el("i", "b6-probe");
  chars[0].after(probe);
  const dy = probe.offsetTop - chars[0].offsetTop;
  probe.remove();
  const at = chars.map((s) => [s.offsetLeft + s.offsetWidth + 4, s.offsetTop + dy]);
  return { el: e, ph, txt, chars, caret, key, arrow, at, rest: [-10, chars[0].offsetTop + dy] }; // at rest: left of the "A"
}

let ground, thumb, line, typeTile, buildTile, tapTile, panel, chat, lines, line1, line2, cardWrap, card, CHECK, pill, comp, labTop, labWrap, labP;

export function init(root) {
  ground = field(root, C.paper);
  // S1: what b5 leaves (spec §8.5.1): the r4-thumb tile (k = f − 827) and the line at its f962 position
  thumb = tile(root, "r4-thumb", { x: 120, y: 120, w: 1040, h: 600, radius: 24, size: [1040, 600], start: 827 / 30 });
  line = line5(root);
  // the tiles: T (right column, r4-type, S2) and M (left column, r4-build in S3, r4-tap in S4)
  typeTile = tile(root, "r4-type", { x: 1240, y: 120, w: 560, h: 784, radius: 24, size: [600, 900], start: 1048 / 30 });
  buildTile = tile(root, "r4-build", { x: 120, y: 120, w: 560, h: 784, radius: 24, size: [560, 840], start: 1086 / 30 });
  tapTile = tile(root, "r4-tap", { x: 120, y: 120, w: 560, h: 784, radius: 24, size: [600, 900], start: 1211 / 30 });
  panel = box(root, "b6-panel", 0, 0, 1160, 1080);
  chat = chat5(root, { x: 1240, y: 190, w: 500, h: 780 });
  chat.final();
  // S3–S4 on the panel: the two lines and the card, each in one wrapper (the push, the creep, the jolts, the lift)
  lines = box(root, "b6-wrap", 0, 0, 1920, 1080);
  lines.style.transformOrigin = `${KEY[0]}px ${KEY[1]}px`;
  line1 = lockup(lines, "Managed for you.", { size: 96, color: C.paper, x: 840, y: baseTop(96, 200) });
  line2 = lockup(lines, "Approved by you.", { size: 96, color: C.paper, x: 840, y: baseTop(96, 304) });
  cardWrap = box(root, "b6-wrap", 0, 0, 1920, 1080);
  cardWrap.style.transformOrigin = `${CC[0]}px ${CC[1]}px`;
  card = replyCard(cardWrap, { x: CARD[0], y: CARD[1], w: CARD[2] });
  card.set("approved");
  CHECK = card.key.innerHTML; // the component's own check + "Approved", so b7's set("approved") matches it
  card.set("empty");
  setStyle(card.dots, "left", "48px"); // the working mark sits where the title will be (left-aligned, on its line)
  setStyle(card.dots, "top", "153px");
  // S1–S2 on the panel: the pill and the composer
  pill = box(root, "b6-pill", 120, 320, null, null, `<img alt=""><b>Konect</b><i></i><em>4 systems connected</em>`);
  setSrc(pill.querySelector("img"), ICON);
  comp = composer(root);
  // ILLUSTRATION (spec §4): top right on paper while the chat card is up (to f1047); from the cut on f1048 one label
  // in paper on the green panel, beside the drawn interface and never beside a footage tile. It keeps the left edge of
  // what it labels (the composer at x 120, then the lines and the card at x 840), rides the slide and takes the push.
  labTop = label(root, "Illustration", { x: 1800, y: 96, color: C.ink, align: "right" });
  labWrap = box(root, "b6-wrap", 0, 0, 1920, 1080);
  labWrap.style.transformOrigin = `${KEY[0]}px ${KEY[1]}px`;
  labP = label(labWrap, "Illustration", { x: 120, y: 56, color: C.paper });
}

const lerp4 = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));
const px = (v) => `${v.toFixed(2)}px`;

/** The composer on frame f: its flight out of the chat card (f966–f981), its opening (f981–f986), at rest, typing
 *  (f1003–f1055), the send on "with." (f1071), riding the panel's slide; it becomes the card's shell on f1094. */
function drawComposer(t, f, dx) {
  const c = comp;
  if (f < 966 - 1e-6 || f >= 1094 - 1e-6) return put(c.el, { o: 0 });
  let r, ring = 0, rad = 24, sh = "0 1px 2px rgb(0 0 0 / 0.16)", phSize = 84, phLeft = 56, phTop = 50, kS = 104, kR = 16, kRight = 40, kTop, s = 1;
  if (f < 981 - 1e-6) {
    const p = outCubic(fprog(t, 966, 981));
    r = lerp4([1264, 840, 452, 96], [120, 424, 1000, 160], p);
    ring = 3 * (1 - p);
    rad = 24 * p;
    sh = `0 ${px(lerp(18, 1, p))} ${px(lerp(36, 2, p))} rgb(0 0 0 / ${lerp(0.22, 0.16, p).toFixed(3)})`;
    phSize = lerp(32, 84, p);
    phLeft = lerp(26, 56, p);
    phTop = (r[3] - (phSize * 100) / 84) / 2; // vertically centred
    kS = lerp(24, 104, p);
    kR = lerp(0, 16, p);
    kRight = lerp(26, 40, p);
    kTop = (r[3] - kS) / 2;
  } else {
    const o = outCubic(fprog(t, 981, 986));
    r = [120, 424, 1000, lerp(160, 336, o)]; // the top stays at 424
    phTop = lerp(30, 50, o);
    kTop = r[3] - lerp(28, 40, o) - 104; // from centred to bottom 40
    s = slap(t, 981, 1.03, 2) ?? 1;
  }
  setStyle(c.el, "left", px(r[0]));
  setStyle(c.el, "top", px(r[1]));
  setStyle(c.el, "width", px(r[2]));
  setStyle(c.el, "height", px(r[3]));
  setStyle(c.el, "border-radius", px(rad));
  setStyle(c.el, "box-shadow", `${ring > 0.01 ? `inset 0 0 0 ${px(ring)} rgb(10 10 10 / 0.2), ` : ""}${sh}`);
  put(c.el, { x: dx, y: jolt(t, 1071 / 30, 4), s });

  // the placeholder: in flight, then at rest; gone while there is text; back on f1077
  const typing = f >= 1003 - 1e-6 && f < 1077 - 1e-6;
  put(c.ph, { o: typing ? 0 : 1 });
  setStyle(c.ph, "left", px(phLeft));
  setStyle(c.ph, "top", px(phTop));
  setStyle(c.ph, "font-size", px(phSize));
  // the typed text: one character every 2 frames from f1003; on "with." it lifts away (clipped by nothing)
  const n = typedChars(f, 1003, TEXT.length, 2, 1);
  put(c.txt, { o: typing ? 1 : 0, y: -260 * inQuad(fprog(t, 1071, 1077)) });
  c.chars.forEach((e, i) => setStyle(e, "visibility", i < n ? "visible" : "hidden"));
  // the caret: from f986, blinking at rest, solid while typing (to f1055), blinking after, at rest again once sent
  const typed = typing && f < 1071 - 1e-6;
  const [cx, cy] = typed ? c.at[n - 1] : c.rest;
  setStyle(c.caret, "left", px(56 + cx));
  setStyle(c.caret, "top", px(50 + cy));
  setStyle(c.caret, "visibility", f >= 986 - 1e-6 && ((typed && f < 1056 - 1e-6) || caretOn(f)) ? "visible" : "hidden");
  // the send element: the chat's green square grows into the key; on "with." it dips to 0.92 (f1071–f1072)
  setStyle(c.key, "left", px(r[2] - kRight - kS));
  setStyle(c.key, "top", px(kTop));
  setStyle(c.key, "width", px(kS));
  setStyle(c.key, "height", px(kS));
  setStyle(c.key, "border-radius", px(kR));
  put(c.key, { s: f >= 1071 - 1e-6 && f < 1073 - 1e-6 ? 0.92 : 1 });
  put(c.arrow, { s: kS / 104 });
}

export function render(t) {
  const f = frame(t);
  const q = wipeEase(fprog(t, 1086, 1095)); // the panel slide, S2 → S3
  const ride = SLIDE * q;

  // ---- S1: b5's last frame (tile k136–k146, the line at f962), covered by the wipe by f974 ----
  const s1 = f < 974 - 1e-6;
  put(thumb.el, { o: s1 ? 1 : 0 });
  if (s1) thumb.frame(t);
  if (s1) line.render(962 / 30);
  else put(line.el, { o: 0 });

  // ---- the green panel: wipes 0 → 1160 over f962–f974 (183 px on the downbeat f963), slides +760 over f1086–f1095 ----
  const R = 1160 * wipeEase(fprog(t, 962, 974));
  setStyle(panel, "left", px(ride));
  setStyle(panel, "width", px(f < 974 - 1e-6 ? R : 1160));

  // ---- the chat card (to f1047): b5's final state; its composer slot is empty from f966. On "tool" (f1032) the
  //      emptied card drops out of the column (the film's discard move: b5's Sales AI window, b7's approved card),
  //      still falling when the column cuts to the tile on f1048 ----
  const cardOn = f < 1048 - 1e-6;
  const fall = inQuad(fprog(t, 1031, 1048));
  put(chat.el, { o: cardOn ? 1 : 0, y: 760 * fall, rz: 4 * fall });
  if (cardOn) {
    put(chat.composer, { o: f < 966 - 1e-6 ? 1 : 0 });
    setStyle(chat.caret, "visibility", caretOn(f) ? "visible" : "hidden");
  }

  // ---- the tiles ----
  const tOn = f >= 1048 - 1e-6 && 1240 + ride < 1920;
  put(typeTile.el, { o: tOn ? 1 : 0, x: ride }); // rides the panel out (held on its last frame, k39, after f1087)
  if (tOn) typeTile.frame(t);
  const bOn = f >= 1086 - 1e-6 && f < 1211 - 1e-6;
  put(buildTile.el, { o: bOn ? 1 : 0, x: -SLIDE * (1 - q) }); // slides in from x −640
  if (bOn) buildTile.frame(t);
  const pOn = f >= 1211 - 1e-6;
  put(tapTile.el, { o: pOn ? 1 : 0 }); // the cut inside the tile; k = f − 1211, contact k51 = f1262
  if (pOn) tapTile.frame(t);

  // ---- the pill and the composer (on the green: they creep, and ride the slide) ----
  const dx = -6 * fprog(t, 998, 1087) + ride;
  const ps = slap(t, 984, 1.08, 2);
  put(pill, { o: ps != null && f < 1094 - 1e-6 ? 1 : 0, s: ps ?? 1, x: dx });
  drawComposer(t, f, dx);

  // ---- S3–S4: the push (f1211–f1261, held) on the lines and the card; the S3 creep (y −6, f1104–f1210) runs back
  //      out under the push, so the card is exactly at CARD_H6 when it lifts ----
  const push = inOut(fprog(t, 1211, 1261));
  const sp = zoom(1, 1.04, push);
  const creep = f < 1211 - 1e-6 ? -6 * fprog(t, 1104, 1210) : -6 * (1 - push);
  put(lines, { o: f >= 1094 - 1e-6 ? 1 : 0, y: sp * creep, s: sp });

  // ---- the labels: on the green from f1048, creeping with the composer (x 120 → 114), then to x 840 on the slide ----
  put(labTop, { o: cardOn ? 1 : 0 });
  put(labWrap, { y: sp * creep, s: sp });
  put(labP, { o: f >= 1048 - 1e-6 ? 1 : 0, x: lerp(-6 * fprog(t, 998, 1087), 720, q) });
  settle(line1, t, [1098, 1114, 1118]);
  settle(line2, t, [1262, 1266, 1271]); // the word cues, unchanged by the contact ruling: Approved, by, you.

  // ---- the card: the composer's shell morphs to CARD_RECT (f1094–f1104), then it builds ----
  const shellOn = f >= 1094 - 1e-6;
  const jy = jolt(t, 1168 / 30, 4) + jolt(t, PRESS / 30, 6);
  const sl = 1 + 0.03 * outCubic(fprog(t, 1292, 1300)); // the lift for H6, about the card's centre
  // one wrapper transform: screen = KEY + sp·(CC − KEY) + sp·(0, creep + jolt) + sp·sl·(p − CC)
  put(cardWrap, {
    o: shellOn ? 1 : 0,
    x: KEY[0] + sp * (CC[0] - KEY[0]) - CC[0],
    y: KEY[1] + sp * (CC[1] - KEY[1] + creep + jy) - CC[1],
    s: sp * sl,
  });
  if (!shellOn) return;
  // the card builds downward: the header and the working mark (236 px), then room for the figures and the sources
  // (372), the tag (472) and the key (600 = CARD_H6), each step complete on the frame its content arrives
  const h = 236 + 136 * outCubic(fprog(t, 1154, 1159)) + 100 * outCubic(fprog(t, 1178, 1183)) + 128 * outCubic(fprog(t, 1183, 1188));
  const m = outCubic(fprog(t, 1094, 1104));
  const rect = m < 1 ? lerp4([120 - 6 + ride, 424, 1000, 336], [CARD[0], CARD[1], CARD[2], 236], m) : [CARD[0], CARD[1], CARD[2], h];
  setStyle(card.el, "left", px(rect[0]));
  setStyle(card.el, "top", px(rect[1]));
  setStyle(card.el, "width", px(rect[2]));
  setStyle(card.el, "height", px(rect[3]));
  const lift = outCubic(fprog(t, 1292, 1300));
  setStyle(card.el, "box-shadow", lift >= 1 ? CARD_H6.shadow : `0 ${px(lerp(1, 24, lift))} ${px(lerp(2, 48, lift))} rgb(0 0 0 / ${lerp(0.18, 0.28, lift).toFixed(3)})`);

  // the working mark (f1104–f1137): square j filled when floor((f − 1104) / 4) % 3 = j
  put(card.dots, { o: f >= 1104 - 1e-6 && f < 1138 - 1e-6 ? 1 : 0 });
  const on = Math.floor((f - 1104) / 4 + 1e-6) % 3;
  [...card.dots.children].forEach((d, j) => d.classList.toggle("on", j === on));
  // the header arrives with the shell; the rest builds on "We build it, connect it, and keep it running."
  rise(card.header, t, 1102);
  put(card.rule, { o: f >= 1105 - 1e-6 ? 1 : 0, sx: Math.max(0.001, outCubic(fprog(t, 1105, 1111))) });
  rise(card.title, t, 1138);
  rise(card.meta, t, 1159);
  [1162, 1165, 1168].forEach((a, i) => {
    const s = slap(t, a, 1.3, 3); // about its left centre
    put(card.chips[i], { o: s == null ? 0 : 1, s: s ?? 1 });
  });
  // the tag: "Needs approval" on "keep"; on "by" it folds over its bottom edge to "Sent · Logged to audit trail"
  const ts = slap(t, 1183, 1.12, 3);
  const flip = 180 * fprog(t, 1266, 1271); // the orange face f1266–f1268, the green face f1269–f1271
  put(card.tagNeed, { o: ts != null && flip < 90 ? 1 : 0, s: ts ?? 1, rx: flip });
  put(card.tagDone, { o: flip > 90 ? 1 : 0, rx: 180 - flip });
  // the key: lands flat on its ink offset on "it", lifts off it on "running." (armed), sinks into it on the tap
  rise(card.keyWrap, t, 1188);
  const off = f < PRESS - 1e-6 ? 10 * (1 - outCubic(fprog(t, 1191, 1195))) : 10 * outCubic(fprog(t, PRESS, PRESS + 2));
  put(card.key, { x: off, y: off });
  card.keyLabel(f >= PRESS + 2 - 1e-6 ? CHECK : "<span>Approve</span>");
  // the quote is marked on "types" (f1228–f1242)
  card.quoteHl(f >= 1228 - 1e-6 ? outCubic(fprog(t, 1228, 1242)) : null);
}
