// 16.07 – 25.43 s (frames f483–f762, above b5 from f737). "And your team still has to learn that dashboard and click
// through it. Nobody tells you this. And nobody shows you what's underneath." (spec-r4.md §8.3, design-b4 S2–Y)
// S2   f483–526  The dive lands (H3): Sales AI's dashboard (dash4) at 1:1, a landing jolt and a creep; the cursor
//                comes in and darts to the sidebar.
// S3   f527–550  Cut on "team": the sidebar at 1.75× as a kinetic list beside two framed crops of real hands on mice
//                (r4-hunt in front, r4-click behind); a violet tooltip pill bridges the seam.
// S4   f551–572  Cut on the groove's downbeat: the wrong menu slaps open, full bleed at 1.9×.
// S5   f573–619  Cut on "dashboard": a real finger jerking a mouse (r4-click) beside the Deals card at 1.6×; tab clicks
//                on "click … through … it", then a sweep past the idle AI panel.
// Hold f620–736  Cut to black on the downbeat (declared hold): "Nobody shows you what's / underneath." builds on its
//                words; only the cursor is left, wiggling, drifting.
// Lift f737–756  The cursor lifts the bottom-right corner as a stiff dog-ear; beat 5 shows under it.
// Yank f757–762  On the hit the whole black sheet is yanked off to the top left (b4 is drawn above b5).
import { clamp, lerp, put, setStyle, show } from "../lib.js";
import { C, baseTop, box, fprog, frame, inOut, inQuad, jolt, lockup, outCubic, outQuad, peeler2, riseEase, settle, slap, snapEase, tile, yank } from "./kit.js";
import { H3 } from "./shots.js";
import { dash4 } from "./ui.js";

export const name = "b4";
export const from = H3;
export const to = 763 / 30;

const VIOLET = "#6b4dff";
const A2 = [480, 540]; // S2's creep centre
const C0 = [1920, 1080]; // the sheet's corner the cursor lifts
const N = [-0.829, -0.559]; // and the direction it lifts in
const G756 = [C0[0] + 400 * N[0], C0[1] + 400 * N[1]]; // the grip at f756, the yank's pivot

// ---------- b4-local: the cursor and its tracks (design-b4 §3.2, §7) ----------

const TIP = [5.5, 5.333]; // the tip in the 43 x 64 element: viewBox (-2 -2 24 36) at 64/36, centred
const CURSOR = `<svg viewBox="-2 -2 24 36" width="43" height="64"><path d="M1 1L1 27.5L7.6 21.3L11.9 31.4L16.2 29.6L11.9 19.6L20.4 19.6Z" fill="#0a0a0a" stroke="#fafaf7" stroke-width="2.1" stroke-linejoin="round"/></svg>`;
/** The pointer, 64 px: set(x, y) puts its tip at (x, y); press scales it 0.92 about the tip. */
function cursor(parent) {
  const e = box(parent, "b4-cursor", 0, 0, 43, 64, CURSOR);
  e.style.transformOrigin = `${TIP[0]}px ${TIP[1]}px`;
  return {
    el: e,
    set(x, y, { on = true, press = false, scale = 1 } = {}) {
      put(e, { o: on ? 1 : 0, x: x - TIP[0], y: y - TIP[1], s: scale * (press ? 0.92 : 1) });
    },
  };
}

/** A key-framed path: keys [[frame, x, y, ease?, ctrl?], …]. Between two keys the arriving key's ease runs; with ctrl
 *  that segment is a quadratic Bézier. Held before the first key and after the last. */
function track(f, keys) {
  if (f <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, x0, y0] = keys[i];
    const [f1, x1, y1, e = (x) => x, ctrl] = keys[i + 1];
    if (f > f1) continue;
    const u = e(clamp((f - f0) / (f1 - f0)));
    if (!ctrl) return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    const v = 1 - u;
    return [v * v * x0 + 2 * v * u * ctrl[0] + u * u * x1, v * v * y0 + 2 * v * u * ctrl[1] + u * u * y1];
  }
  const k = keys[keys.length - 1];
  return [k[1], k[2]];
}
/** A hand's tremor at rest (design-b4 §3.4): x 2·sin, y 1.5·cos of 2π(f − a)/3.1. */
const tremor = (f, a) => {
  const u = (2 * Math.PI * (f - a)) / 3.1;
  return [2 * Math.sin(u), 1.5 * Math.cos(u)];
};

// S2 (world px, design-b4 §3.4 and spec §8.3.1): in from the right, rest, then the dart to the sidebar
const S2_PATH = [[490, 1960, 760], [500, 1180, 640, outCubic], [507, 1180, 640], [513, 560, 410, outCubic], [517, 210, 448, outQuad], [521, 230, 300, snapEase], [526, 236, 352, inOut]];
// S3 (screen px, §3.5): from Sequences, overshooting to Automations, snapping back to Forecasts, a rest, then away
const S3_PATH = [[527, 413, 585], [537, 470, 848, outCubic], [540, 492, 694, snapEase], [546, 492, 694], [550, 560, 380, inQuad]];
// S4 (screen px, §3.6): pressed on the chip, then down the wrong menu and away toward the tiles
const S4_PATH = [[551, 600, 125], [554, 600, 125], [559, 430, 360, outCubic], [563, 460, 670, outCubic], [567, 450, 560, snapEase], [572, 900, 700, inQuad]];
// S5 (screen px, §3.7): the four tab clicks, then the sweep past the AI panel: inOut along the Bézier to 3 px past
// (1700, 1010) along its end tangent, settling back on it
const SWEEP_END = [1700, 1010];
const SWEEP_OVER = (() => {
  const dx = SWEEP_END[0] - 1500, dy = SWEEP_END[1] - 700, L = Math.hypot(dx, dy);
  return [SWEEP_END[0] + (3 * dx) / L, SWEEP_END[1] + (3 * dy) / L];
})();
const S5_PATH = [
  [573, 1060, 330], [582, 1170, 140, outCubic], [585, 1170, 140],
  [589, 1350, 140, outCubic], [592, 1350, 140],
  [596, 1530, 140, outCubic], [599, 1530, 140],
  [603, 1015, 140, outCubic], [606, 1015, 140],
  [617, SWEEP_OVER[0], SWEEP_OVER[1], inOut, [1500, 700]], [619, SWEEP_END[0], SWEEP_END[1], outCubic],
];
const PRESS = new Set([551, 552, 584, 585, 591, 592, 598, 599, 605, 606]);
// S5's clicks: frame → the Deals tab it selects
const CLICKS = [[584, 1], [591, 2], [598, 3], [605, 0]];

/** The cursor in the hold (design-b4 §3.8), screen px. */
function holdCursor(f) {
  const drift = clamp((f - 620) / 9);
  let p = [1700 + drift, 1010 + 0.5 * drift]; // f620–f629: where S5 left it, 1 px of drift
  if (f >= 630 && f <= 646) {
    // the wake-up wiggle
    const u = f - 630, w = Math.sin((2 * Math.PI * u) / 5.4) * (1 - u / 16);
    p = [p[0] + 34 * w, p[1] + 6 * w];
  }
  if (f > 646 && f <= 703) {
    const q = inOut(clamp((f - 646) / (700 - 646))); // f647–f700, to just right of where the full stop lands
    p = [lerp(p[0], 1652, q), lerp(p[1], 688, q)];
  }
  const lis = (g) => {
    const u = g - 708; // f708–f726: idle drift, a ±5 px Lissajous
    return [1652 + 5 * Math.sin((2 * Math.PI * u) / 18), 688 + 5 * Math.sin((2 * Math.PI * u) / 27)];
  };
  if (f > 703 && f <= 708) {
    const s = 3 * Math.sin((Math.PI * (f - 703)) / 5) * Math.SQRT1_2; // a 3 px nudge down-left and back as the word lands
    p = [1652 - s, 688 + s];
  }
  if (f > 708 && f <= 726) p = lis(f);
  if (f > 726) {
    const q = outCubic(clamp((f - 726) / 10)), o = lis(726); // f726–f736: just inside the corner
    p = [lerp(o[0], 1914, q), lerp(o[1], 1076, q)];
  }
  return p;
}

const navAt = (x, y) => {
  if (x < 20 || x > 300) return -1;
  const i = Math.floor((y - 128) / 66);
  return i >= 0 && i < 11 && y - (128 + 66 * i) <= 54 ? i : -1;
};

// ---------- the scene ----------

let s2, s3, s4, s5, yshadow, sheet, face, line1, line2, peel, cur, tipPill, backTile, frontTile, clickTile;

/** A world group holding one dash4 (1920 x 1080 world px), placed with put() from transform-origin 0 0. */
function dashWorld(parent, { under = false } = {}) {
  const w = box(parent, "b4-world", 0, 0, 1920, 1080);
  if (under) {
    // the dashboard's own canvas and sidebar continued past its edges, so the landing jolt never opens a gap at the
    // frame's edge (covered by the dashboard everywhere else)
    box(w, "b4-under", -60, -60, 2040, 1200);
    box(w, "b4-under b4-under--side", -60, -60, 380, 1200);
  }
  const d = dash4(w);
  d.reset();
  return { el: w, d };
}

const LOCK = `<svg viewBox="0 0 20 24" width="22" height="26"><rect x="1" y="10" width="18" height="13" rx="3" fill="#fff"/><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#fff" stroke-width="3"/></svg>`;

export function init(root) {
  // S2: the dashboard full frame
  s2 = box(root, "b4-shot", 0, 0, 1920, 1080);
  s2.w = dashWorld(s2, { under: true });

  // S3: ink; the sidebar panel (clip 0–1100); the back and front tiles; the tooltip pill across the seam
  s3 = box(root, "b4-shot b4-ink", 0, 0, 1920, 1080);
  const p3 = box(s3, "b4-clip", 0, 0, 1100, 1080);
  s3.w = dashWorld(p3);
  backTile = tile(s3, "r4-click", { x: 1380, y: 130, w: 360, h: 270, radius: 24, size: [600, 660], focus: [0.5, 0.45], start: 527 / 30, offset: 48 / 30 });
  frontTile = tile(s3, "r4-hunt", { x: 1180, y: 320, w: 620, h: 520, radius: 24, size: [620, 520], start: 527 / 30 });
  tipPill = box(s3, "b4-tip", 572, 666, null, 72, `${LOCK}Forecasts · ask an admin for access`);
  tipPill.dataset.bridge = "";

  // S4: the wrong menu, full bleed
  s4 = box(root, "b4-shot", 0, 0, 1920, 1080);
  s4.w = dashWorld(s4);
  setStyle(s4.w.d.menu, "transform-origin", "0 0");

  // S5: ink; the finger on the mouse; the Deals card and the AI panel (clip 880–1920)
  s5 = box(root, "b4-shot b4-ink", 0, 0, 1920, 1080);
  clickTile = tile(s5, "r4-click", { x: 160, y: 210, w: 600, h: 660, radius: 24, size: [600, 660], start: 573 / 30 });
  const p5 = box(s5, "b4-clip", 880, 0, 1040, 1080);
  s5.w = dashWorld(p5);

  // the black sheet (hold, lift, yank): its shadow, its face with the line, the peel's layer and the one cursor, which
  // also points through S2–S5 (it is the top layer from f490)
  yshadow = box(root, "b4-yshadow", 0, 0, 1920, 1080);
  sheet = box(root, "b4-sheet", 0, 0, 1920, 1080);
  face = box(sheet, "b4-face", 0, 0, 1920, 1080);
  line1 = lockup(face, "Nobody shows you what's", { size: 104, color: C.paper, x: 120, y: baseTop(104, 600) });
  // "underneath." drops a line to start under "what's" (its measured left edge)
  line2 = lockup(face, "underneath.", { size: 104, color: C.paper, x: 120 + line1.words[3].mask.offsetLeft, y: baseTop(104, 718) });
  const layer = box(sheet, "b4-peel", 0, 0, 1920, 1080);
  peel = peeler2(face, 1920, 1080, {
    layer, stiff: 0.9, back: "#2c2c2a", backStops: [["#262624", 0], ["#2c2c2a", "55%"], ["#3b3b38", "100%"]],
    edge: "rgb(255 255 255 / 0.34)", edgeW: 2, light: [0.6, 0.8], alpha: 0.34, castO: (d) => 10 + 0.04 * d, castB: [16, 16], foot: [24, 0.18], margin: 0.5,
  });
  cur = cursor(sheet);
}

export function render(t) {
  const f = frame(t);
  show(s2, f < 527);
  show(s3, f >= 527 && f < 551);
  show(s4, f >= 551 && f < 573);
  show(s5, f >= 573 && f < 620);
  put(face, { o: f >= 620 ? 1 : 0 });

  if (f < 527) renderS2(t, f);
  else if (f < 551) renderS3(t, f);
  else if (f < 573) renderS4(t, f);
  else if (f < 620) renderS5(t, f);
  else renderHold(t, f);

  // the lift (f737–f756) and the yank (f757–f762); identity before
  const d = f < 737 ? 0 : 400 * snapEase(fprog(t, 737, 756));
  const tipAt = [C0[0] + 0.95 * d * N[0], C0[1] + 0.95 * d * N[1]]; // the stiff flap's tip: m + 0.9·(G − m)
  peel(C0, [C0[0] + d * N[0], C0[1] + d * N[1]], undefined, { foot: f < 757 });
  if (f >= 737) cur.set(tipAt[0], tipAt[1]);
  yank(sheet, t, 756, 762, G756, { dx: -2300, dy: -1400, rot: -9, grow: 0.05, shadow: yshadow });
}

function renderS2(t, f) {
  // dash4 at world (0, 0): screen = A + k·(world − A) + (0, jolt), k creeping 1 → 1.04 over the shot
  const k = 1 + 0.04 * fprog(t, 483, 527);
  const jy = jolt(t, 483 / 30, 6);
  put(s2.w.el, { x: A2[0] * (1 - k), y: A2[1] * (1 - k) + jy, s: k });
  const d = s2.w.d;
  if (f < 490) {
    d.hover(-1);
    cur.set(0, 0, { on: false });
    return;
  }
  let [wx, wy] = track(f, S2_PATH);
  if (f >= 500 && f <= 506) {
    const [tx, ty] = tremor(f, 500);
    wx += tx;
    wy += ty;
  }
  d.hover(f >= 507 ? navAt(wx, wy) : -1); // the nav hover follows the tip from f507
  // the cursor is world-space here: 64 px at k 1, scaled with the creep
  cur.set(A2[0] + k * (wx - A2[0]), A2[1] + k * (wy - A2[1]) + jy, { scale: k });
}

function renderS3(t, f) {
  // the sidebar at 1.75× from O (0, 18), creeping to 1.78 about the screen point (300, 540)
  const k = 1.75 + 0.03 * fprog(t, 527, 551), c = k / 1.75;
  const tx = 300 * (1 - c) - k * 0, ty = 540 * (1 - c) - k * 18;
  put(s3.w.el, { x: tx, y: ty, s: k });
  backTile.frame(t);
  frontTile.frame(t);
  const sc = slap(t, 541, 1.08, 2); // "Forecasts · ask an admin for access", about its left centre
  put(tipPill, { o: sc == null ? 0 : 1, s: sc ?? 1 });
  let [x, y] = track(f, S3_PATH);
  if (f >= 540 && f <= 546) {
    const [ox, oy] = tremor(f, 540);
    x += ox;
    y += oy;
  }
  s3.w.d.hover(navAt((x - tx) / k, (y - ty) / k));
  cur.set(x, y);
}

function renderS4(t, f) {
  // full bleed at 1.9× from O (300, 92), creeping to 1.94 about (520, 300); the whole world jolts on the cut
  const k = 1.9 + 0.04 * fprog(t, 551, 573), c = k / 1.9;
  const tx = 520 * (1 - c) - k * 300, ty = 300 * (1 - c) - k * 92 + jolt(t, 551 / 30, 6);
  put(s4.w.el, { x: tx, y: ty, s: k });
  const d = s4.w.d;
  d.chipOpen(true);
  d.open(true);
  const ms = slap(t, 551, 1.06, 3) ?? 1; // the menu slaps open about its top-left
  put(d.menu, { s: ms });
  const [x, y] = track(f, S4_PATH);
  // the hovered item follows the tip: the menu's items, 54 world px apart from (378, 200), under its slap scale
  const wx = 368 + ((x - tx) / k - 368) / ms, wy = 190 + ((y - ty) / k - 190) / ms;
  const i = Math.floor((wy - 200) / 54);
  d.menuHover(wx >= 378 && wx <= 698 && i >= 0 && i < 6 ? i : -1);
  cur.set(x, y, { press: PRESS.has(f) });
}

function renderS5(t, f) {
  // the Deals card and the AI panel at 1.6×: screen x = 880 + (world − 1270)·1.6, y = (world − 376)·1.6, creeping to
  // 1.63 about the screen point (1400, 540); in the clip box's px (left 880)
  const k = 1.6 + 0.03 * fprog(t, 573, 620), c = k / 1.6;
  const tx = 520 * (1 - c) - k * 1270, ty = 540 * (1 - c) - k * 376;
  put(s5.w.el, { x: tx, y: ty, s: k });
  clickTile.frame(t);
  const d = s5.w.d;
  // the tabs: each click swaps the rows at once; they rise 8 → 0 px and the underline slides over 4 frames
  let tab = 0, prev = 0, at = null;
  for (const [cf, i] of CLICKS) if (f >= cf) (prev = tab), (tab = i), (at = cf);
  d.tab(tab);
  const q = at == null ? 1 : outCubic(fprog(t, at, at + 4));
  const [x0, w0] = d.tabX(prev), [x1, w1] = d.tabX(tab);
  setStyle(d.underline, "left", `${lerp(x0, x1, q).toFixed(2)}px`);
  setStyle(d.underline, "width", `${lerp(w0, w1, q).toFixed(2)}px`);
  const rise = at == null ? 0 : 8 * (1 - riseEase(fprog(t, at, at + 4)));
  for (const r of d.rows) put(r, { y: rise });
  const [x, y] = track(f, S5_PATH);
  // the AI input's hover ring while the tip passes over it (design-b4 §3.7, "about f611–f615"). The binding inOut sweep
  // crosses the input (world rect (1324, 882) 500 x 66) at full speed, inside it on one frame only (f613), so the ring
  // also holds for the two frames after the tip leaves it, the way a hover lets go: on f613–f615, never before the tip.
  const over = (g) => {
    const [gx, gy] = track(g, S5_PATH);
    const gk = 1.6 + 0.03 * clamp((g - 573) / 47), gc = gk / 1.6;
    const wx = (gx - 880 - (520 * (1 - gc) - gk * 1270)) / gk, wy = (gy - (540 * (1 - gc) - gk * 376)) / gk;
    return wx >= 1324 && wx <= 1824 && wy >= 882 && wy <= 948;
  };
  d.aiHover(over(f) || over(f - 1) || over(f - 2));
  cur.set(x, y, { press: PRESS.has(f) });
}

function renderHold(t, f) {
  // the line settles on its words; "Nobody" answers the second "nobody"; both lines creep up 8 px
  settle(line1, t, [622, 683, 693, 696]);
  settle(line2, t, [703]);
  put(line1.words[0].mask, { y: jolt(t, 671 / 30, 5) });
  const cy = -8 * fprog(t, 622, 736);
  put(line1.el, { y: cy });
  put(line2.el, { y: cy });
  if (f < 737) {
    const [x, y] = holdCursor(f);
    cur.set(x, y);
  }
}
