// 43.50 – 52.64 s (f1305–f1579). "One price per person, with the AI included. Not a stack of subscriptions, and nearly
// three times the output from the team you already have." (spec-r4.md §8.6; design-b7 §3–§5, binding)
// S1  f1305–1340  H6: on the downbeat the approved card drops away; b6's green panel is shoved back to x 1160; seven
//                 subscription cards slam onto a cascading pile, one per 16th note, each with its footage playing.
// S2  f1337–1428  Into "One" the pile squares up against the panel; "One price." and "AI included." settle on the green;
//                 on "per person" a highlighter runs down the "/ seat" units.
// S2b f1429–1476  "Not a stack of subscriptions": the cards slide together into one card, which closes like a shutter
//                 to a 12 px line; on the beat (f1460) the line turns green; the panel leaves and the line glides.
// S3  f1477–1550  Cut on the beat to paper: "Nearly 3× ▬ the output."; on "times" the line opens into a window on the
//                 team's hands and papers (r4-team), which pushes in slowly.
// S3b f1551–1579  The green "3×" grows about the crossing of its × until the frame is all green on f1579 (H7); the
//                 words and the window are pushed out of its way.
import { clamp, clipImg, el, put, setSrc, setStyle } from "../lib.js";
import { C, baseTop, box, clipWindow, field, fprog, frame, inOut, inQuad, jolt, label, lockup, outCubic, outQuint, riseEase, settle, slap, zoom } from "./kit.js";
import { CARD_H6, H6, H7 } from "./shots.js";
import { clipFrame, replyCard } from "./ui.js";

export const name = "b7";
export const from = H6;
export const to = H7;

const px = (v) => `${v.toFixed(2)}px`;

// ---------- the seven subscriptions (design-b7 §3.3), top of the pile first: the order they slam ----------

// a: the slam frame (the picture's clip frame 0). top: the picture's top at rest, card px. fy: its pan: once the next
// card has landed on it, the image top goes to −fy over 6 frames, so the strip left in view shows the action.
// Two cards never pan (coordinator rulings):
// - r4-sub-write (the front card) stays at −96 for its whole life: any lower and the laptop's legible key text (prepared
//   rows below 589) would come into the window;
// - r4-sub-sheet stays at −72: the printed mark at its paper's bottom edge (prepared y 578–592, x 347–394) already has
//   its top 11 px inside the window at −96, and the designed pan would bring in the rest. At −72 the window ends at
//   prepared row 564, 13 card px above the mark, wherever the card is uncovered (f1324–f1327, f1430–f1437).
const SUBS7 = [
  { name: "AI support bot", amt: "$45", unit: "/ seat", l1: "25 seats × $45", l2: "$1,125 per month", clip: "r4-sub-support", a: 1305, top: -96, fy: 100 },
  { name: "AI meeting notes", amt: "$18", unit: "/ seat", l1: "25 seats × $18", l2: "$450 per month", clip: "r4-sub-notes", a: 1307, top: -96, fy: 192 },
  { name: "AI sales assistant", amt: "$49", unit: "/ seat", l1: "25 seats × $49", l2: "$1,225 per month", clip: "r4-sub-sales", a: 1311, top: -96, fy: 192 },
  { name: "AI research tool", amt: "$25", unit: "/ seat", l1: "25 seats × $25", l2: "$625 per month", clip: "r4-sub-research", a: 1315, top: -96, fy: 150 },
  { name: "Automation credits", amt: "$60", unit: "/ month", l1: "5,000 runs a month", l2: "then $0.02 a run", clip: "r4-sub-auto", a: 1320, top: -96, fy: 192 },
  { name: "AI spreadsheet tool", amt: "$20", unit: "/ seat", l1: "25 seats × $20", l2: "$500 per month", clip: "r4-sub-sheet", a: 1324, top: -72, fy: null },
  { name: "AI writing assistant", amt: "$30", unit: "/ seat", l1: "25 seats × $30", l2: "$750 per month", clip: "r4-sub-write", a: 1328, top: -96, fy: null },
];
// S2b: the frame each card starts its slide onto the middle slot (y 316, card 3's own place); it arrives 6 frames later
const SLIDE = [1429, 1433, 1436, null, 1436, 1433, 1429];
const ARRIVALS = [1435, 1439, 1442];
const SLOT = [120, 316]; // the squared pile's middle slot: centred on y 540
const SQUARE = 1337; // the square-up's first frame
const CONTACT = "0 -6px 18px rgb(0 0 0 / 0.22)"; // the only soft shadow: where one card touches the one behind
const CONTACT_CLIP = "inset(-24px 0 0 0 round 0 0 24px 24px)"; // so it shows above the card only, never as a halo on the green
const RING = "inset 0 0 0 1.5px rgb(10 10 10 / 0.1)";

/** A subscription plan card, 1000 × 448 (b7-local; design-b7 §3.3). `pic` is the 440 × 448 picture window; its image
 *  is the 520 × 694 prepared frame drawn at 480 × 640 card px (0.923; 0.997 inside the 1.08 slap), and the scene sets
 *  its top for the pan. `unit` is the span the highlighter fills. */
function subCard7(parent, sub) {
  const e = box(parent, "b7-sub", 0, 0);
  const pic = box(e, "b7-pic", 0, 0);
  const img = clipImg(pic, sub.clip, 480, 640, "b7-img");
  box(e, "b7-name", 472, 0, null, null, sub.name);
  const price = el("div", "b7-price", e, `<b>${sub.amt}</b><span>${sub.unit}</span>`); // right edge at x 968
  box(e, "b7-rule", 472, 95);
  box(e, "b7-kick", 472, 128, null, null, "YOUR PLAN");
  box(e, "b7-l1", 472, 162, null, null, sub.l1);
  box(e, "b7-l2", 472, 212, null, null, sub.l2);
  box(e, "b7-l3", 472, 270, null, null, "Billed monthly · renews Jan 1");
  box(e, "b7-btn", 472, 360, null, null, sub.unit === "/ seat" ? "Manage seats" : "Manage plan");
  return { el: e, pic, img, unit: price.querySelector("span") };
}

// ---------- S3: "Nearly 3× [window] the output." (design-b7 §3.7–3.9) ----------

const BASE7 = 616; // the sentence's shared baseline
// The sentence is centred on the frame from its measured widths (Nearly 276.4, "3" 110.2, "the output." 504.0):
// it runs from x 104 to x 1817. The design's x positions came from narrower, fallback-font widths, and ran the line
// to x 1844 with the "3" touching the ×.
const NEARLY_X = 104, OUTPUT_X = 1313; // "Nearly" and "the output.": 96 px, box lefts
const X3 = 410.4; // the "3": 192 px, box left
const CROSS = [578.6, 552.6]; // where the ×'s bars cross
const WIN = [669, 540, 600]; // the window: left, centre line, width
const CREEP = -10; // the lockup's creep over f1480–f1550 (not the window's)
const WIN_K = 600 / 660; // the window's picture: prepared 660 × 440, pushed in from 600 × 400 to 100% (f1498–f1579)
const X_HALF = 51; // the ×'s half width: what pushes the window and "the output." out as it grows
// the growth pivots on the crossing as the creep leaves it on f1550, and carries it to the frame's centre
const PIVOT = [CROSS[0], CROSS[1] + CREEP];
const SVG = "http://www.w3.org/2000/svg";

/** The × as two square-ended bars at ±45° about (0, 0), `across` px across and `stroke` px thick (b7-local). One
 *  outline (a plus sign turned 45°), not two rects: vector, so it stays sharp at any scale, and with no edge inside the
 *  shape, so where it covers the frame every pixel is its exact colour. Returns the SVG markup. */
const xMark = ({ across = 92, stroke = 14, color = C.green } = {}) => {
  const a = (across * Math.SQRT2) / 2, h = stroke / 2;
  const pts = [[h, h], [a, h], [a, -h], [h, -h], [h, -a], [-h, -a], [-h, -h], [-a, -h], [-a, h], [-h, h], [-h, a], [h, a]];
  return `<path d="M${pts.map((p) => p.join(" ")).join("L")}Z" fill="${color}" transform="rotate(45)"/>`;
};

/** "3×" as one SVG group over the whole frame (b7-local): the "3" as SVG text on the sentence's baseline, the × drawn
 *  with xMark. set(t) settles both on f1491 (the "3" as a word, the × with the same rise), creeps them with the
 *  sentence, and grows the group from f1551 (growTo). */
function threeX(parent) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "b7-x3");
  svg.setAttribute("width", "1920");
  svg.setAttribute("height", "1080");
  svg.setAttribute("viewBox", "0 0 1920 1080");
  svg.innerHTML = `<g><text class="b7-three" x="${X3}" y="${BASE7}">3</text><g>${xMark()}</g></g>`;
  parent.append(svg);
  const group = svg.firstElementChild;
  const [three, cross] = group.children;
  const attr = (e, v) => {
    if (e._t !== v) e.setAttribute("transform", (e._t = v));
  };
  // a word's settle (kit settle) pivots on its box's (0, 80%): the "3"'s box top is baseTop(192, 616)
  const O = [X3, baseTop(192, BASE7) + 0.8 * 192];
  const o = { el: svg, group, three, cross };
  o.set = (t) => {
    const u = clamp((frame(t) - 1491) / 5);
    const rise = (1 - riseEase(u)) * 0.24 * 0.486 * 192;
    const sc = 0.94 + 0.06 * outQuint(u);
    attr(three, `translate(${O[0]} ${(O[1] + rise).toFixed(3)}) scale(${sc.toFixed(5)}) translate(${-O[0]} ${-O[1]})`);
    attr(cross, `translate(${CROSS[0]} ${(CROSS[1] + rise).toFixed(3)})`);
    return growTo(group, t, 1551, 1579, { origin: PIVOT, to: [960, 540], s1: 104, pre: [0, CREEP * fprog(t, 1480, 1550)] });
  };
  return o;
}

/** Grows an SVG group (b7-local): zoom(1, s1, fprog) about `origin`, with an inOut translate of `origin` to `to`.
 *  `pre` is a translation applied before the growth (the creep). Sets the transform attribute; returns the scale. */
function growTo(g, t, a, b, { origin, to, s1, pre = [0, 0] }) {
  const p = fprog(t, a, b);
  const s = zoom(1, s1, p), m = inOut(p);
  const v = `translate(${(origin[0] + m * (to[0] - origin[0])).toFixed(3)} ${(origin[1] + m * (to[1] - origin[1])).toFixed(3)}) scale(${s.toFixed(5)}) translate(${(pre[0] - origin[0]).toFixed(3)} ${(pre[1] - origin[1]).toFixed(3)})`;
  if (g._t !== v) g.setAttribute("transform", (g._t = v));
  return s;
}

let panel, one, ai, wrap, lab, deck, cards, bar, paper, sentence, nearly, output, win, x3;

export function init(root) {
  field(root, C.ink);
  // the green panel (b6's, x 760 on f1305); it always runs past the right edge
  panel = box(root, "b7-panel", 760, 0, 1160, 1080);
  // the line, on the panel and moving with it: x = panel left + 80, baselines 488 and 600
  one = lockup(panel, "One price.", { size: 96, color: C.paper, x: 80, y: baseTop(96, 488) });
  ai = lockup(panel, "AI included.", { size: 96, color: C.paper, x: 80, y: baseTop(96, 600) });
  // H6: b6's approved card, rebuilt exactly as b6 leaves it (one wrapper at CARD_H6, the component in "approved")
  wrap = box(root, "b7-wrap", 0, 0, 1920, 1080);
  wrap.style.transformOrigin = `${CARD_H6.x + CARD_H6.w / 2}px ${CARD_H6.y + CARD_H6.h / 2}px`;
  const card = replyCard(wrap, { x: CARD_H6.x, y: CARD_H6.y, w: CARD_H6.w });
  card.set("approved");
  card.el.style.boxShadow = CARD_H6.shadow;
  // ILLUSTRATION, paper on ink under the pile, while the drawn Konect card is on screen (f1305–f1311)
  lab = label(root, "Illustration", { x: 120, y: 944, color: C.paper });
  // the pile: one deck (clipped as a whole by the shutter), the cards inside it in slam order
  deck = box(root, "b7-deck", 0, 0, 1920, 1080);
  cards = SUBS7.map((s) => subCard7(deck, s));
  // the one line the pile closes to
  bar = box(root, "b7-bar", SLOT[0], 534, 1000, 12);
  // S3: paper; the sentence (its words in one group, for the creep); the window, which is the green line until it
  // opens; "3×" on top, because it grows over everything
  paper = field(root, C.paper);
  sentence = box(root, "b7-sentence", 0, 0, 1920, 1080);
  nearly = lockup(sentence, "Nearly", { size: 96, color: C.ink, x: NEARLY_X, y: baseTop(96, BASE7) });
  output = lockup(sentence, "the output.", { size: 96, color: C.ink, x: OUTPUT_X, y: baseTop(96, BASE7) });
  win = clipWindow(root, { fill: C.green });
  x3 = threeX(root);
}

export function render(t) {
  const f = frame(t);
  const paperOn = f >= 1477 - 1e-6; // the cut to paper, on the beat

  // ---- the green panel: b6's left edge (760) shoved back to 1160 as the pile slams in (f1305–f1310); it leaves
  //      with its lines over f1462–f1476, still leaving when the frame cuts to paper ----
  put(panel, { o: !paperOn ? 1 : 0 });
  setStyle(panel, "left", px(760 + 400 * outCubic(fprog(t, 1305, 1310)) + 760 * inQuad(fprog(t, 1462, 1477))));
  settle(one, t, [1341, 1346]);
  settle(ai, t, [1390, 1398]);

  // ---- H6: the approved card drops away from CARD_H6 (f1305–f1311), turning about its own centre; the label ----
  const drop = inQuad(fprog(t, 1305, 1312));
  const cardOn = f < 1312 - 1e-6;
  put(wrap, { o: cardOn ? 1 : 0, x: CARD_H6.dx, y: CARD_H6.dy + 1250 * drop, rz: 5 * drop, s: CARD_H6.s });
  put(lab, { o: cardOn ? 1 : 0 });

  // ---- the pile, to f1457; on f1458 the line takes its place ----
  const deckOn = f < 1458 - 1e-6;
  put(deck, { o: deckOn ? 1 : 0 });
  // S2b, on "subscriptions,": the deck closes like a shutter to a 12 px band about y 540 (clipped, never scaled)
  const shut = outCubic(fprog(t, 1452, 1458));
  const h = 448 - 436 * shut;
  setStyle(deck, "clip-path", shut > 0 ? `inset(${px(540 - h / 2)} ${1920 - SLOT[0] - 1000}px ${px(540 - h / 2)} ${SLOT[0]}px round ${px(Math.min(24, h / 2))})` : "none");
  const knock = ARRIVALS.reduce((a, at) => a + jolt(t, at / 30, 4), 0);
  if (deckOn) cards.forEach((c, k) => {
    const s = SUBS7[k];
    const sc = slap(t, s.a, 1.08, 3); // about the card's centre; lands on a + 3
    if (sc == null) return put(c.el, { o: 0 });
    // S1: the cascade, stepping right onto the green. S2: the pile squares up against the panel, front card first,
    // and each card jolts as it arrives. It starts 4 frames before "One" (f1341), so the cards that overhang the
    // panel have cleared the word's place by its cue frame
    const sq = outCubic(fprog(t, SQUARE + (6 - k), SQUARE + 6 + (6 - k)));
    const x = SLOT[0] + 48 * k * (1 - sq) + jolt(t, (SQUARE + 6 + (6 - k)) / 30, -5);
    // each later landing knocks every card already down
    let y = 28 + 96 * k;
    for (let j = k + 1; j < SUBS7.length; j++) y += jolt(t, (SUBS7[j].a + 3) / 30, 6);
    // S2b, "Not a stack": pairs slide onto the middle slot (0 and 6, 1 and 5, 2 and 4); card 6 comes up over the rest
    // (card 3 rests there already); each arrival knocks whatever rests on the slot, the arriving card with it
    const sl = SLIDE[k] == null ? 1 : outCubic(fprog(t, SLIDE[k], SLIDE[k] + 6));
    if (SLIDE[k] != null) y += (SLOT[1] - y) * sl;
    if (sl >= 1) y += knock;
    put(c.el, { x, y, s: sc });
    // while it slaps it is in the air: a drop shadow; after that the contact shadow
    const u = f - s.a;
    setStyle(c.el, "box-shadow", `${u < 3 - 1e-6 ? `0 ${px(22 - 6 * u)} ${px(44 - 10 * u)} rgb(0 0 0 / 0.45)` : CONTACT}, ${RING}`);
    setStyle(c.el, "clip-path", u < 3 - 1e-6 ? "none" : CONTACT_CLIP);
    // the picture: clip frame 0 on the slam frame; once the next card has landed on it, it pans (6 frames)
    const pan = s.fy == null ? 0 : outCubic(fprog(t, SUBS7[k + 1].a + 3, SUBS7[k + 1].a + 9));
    setStyle(c.img, "top", px(s.fy == null ? s.top : s.top + (-s.fy - s.top) * pan));
    setSrc(c.img, clipFrame(s.clip, Math.round(f - s.a)));
    // the highlighter on "per person": down the "/ seat" units, one card after another (never on "/ month")
    if (s.unit === "/ seat") setStyle(c.unit, "background-size", `${(100 * fprog(t, 1355 + 2 * k, 1359 + 2 * k)).toFixed(1)}% 100%`);
  });

  // ---- the line: paper on f1458–f1459; green on the beat (f1460) with a slap on its thickness; as the panel leaves
  //      it glides to the window's place, (696, 534) 600 × 12, moving until the cut (f1462–f1476) ----
  put(bar, { o: f >= 1458 - 1e-6 && !paperOn ? 1 : 0, sy: slap(t, 1460, 1.5, 3) ?? 1 });
  const g = inOut(fprog(t, 1462, 1476));
  setStyle(bar, "left", px(SLOT[0] + (WIN[0] - SLOT[0]) * g));
  setStyle(bar, "width", px(1000 + (WIN[2] - 1000) * g));
  setStyle(bar, "background", f >= 1460 - 1e-6 ? C.green : C.paper);

  // ---- S3: the cut to paper (f1477); the line stays where the glide left it, now as the window ----
  put(paper, { o: paperOn ? 1 : 0 });
  put(sentence, { o: paperOn ? 1 : 0, y: CREEP * fprog(t, 1480, 1550) });
  settle(nearly, t, [1480]);
  settle(output, t, [1509, 1514]);
  // "3×": settles on "three" (f1491); S3b: from f1551 it grows about the ×'s crossing until the frame is all green
  put(x3.el, { o: f >= 1491 - 1e-6 ? 1 : 0 });
  const grown = x3.set(t);
  // the "3" has grown out of the frame's left edge by 15×: it is not drawn beyond 20×
  setStyle(x3.three, "visibility", grown > 20 ? "hidden" : "visible");
  // S3b: the growing "3×" pushes its neighbours out of the frame: "Nearly" keeps its gap to the 3's left edge, the
  // window and "the output." keep theirs to the ×'s right edge (both 0 until f1551)
  const cx = PIVOT[0] + inOut(fprog(t, 1551, 1579)) * (960 - PIVOT[0]);
  const pushL = cx - grown * (PIVOT[0] - X3) - X3;
  const away = cx + grown * X_HALF - (PIVOT[0] + X_HALF);
  setStyle(nearly.el, "translate", `${px(pushL)} 0px`);
  setStyle(output.el, "translate", `${px(away)} 0px`);
  // the window opens from the line on "times" (f1498–f1506); the picture plays from clip frame 0 on f1498 and pushes
  // in from 600 × 400 to its prepared 660 × 440 (never above 100%)
  put(win.el, { o: paperOn ? 1 : 0 });
  const wh = 12 + 388 * outCubic(fprog(t, 1498, 1506));
  win.set(WIN[0] + away, WIN[1] - wh / 2, WIN[2], wh);
  if (f >= 1498 - 1e-6) win.show("r4-team", Math.round(f - 1498), { scale: Math.min(1, WIN_K + (1 - WIN_K) * fprog(t, 1498, 1579)) });
  else win.hide();
}
