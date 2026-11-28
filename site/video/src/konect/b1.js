// 0 – 4.93 s (frames f0–f147). "That AI tool you pay for every month? Check what's inside."
// S1 f0–36    Sales AI's own ad: a violet column with its light wordmark and the one "AI-powered" badge across the
//             seam, beside a real contract being signed (Mixkit 241).
// S2 f37–70   The same product in use: its dashboard as a frosted pane lying on a real sales team's table (Mixkit
//             4809, from above). The plan prints $1,225 / mo on "pay"; the renewal rolls a month on "every" and
//             again on "month?". The camera eases in to S3's framing.
// S3 f71–118  A violet panel slides over the left third and "Check what's inside." settles on it. The man at the
//             table reaches across; on the beat at the end of "inside." (f105) his fingertips reach the pane's
//             corner: the badge flicks off, the pane jolts and its corner lifts.
// S4 f119–147 The pane peels off the real table like a sticker; under it lies a plain frosted sheet with the bare
//             chat (the same conversation, no logo). The panel slides away; b2 cuts on "same".
import { clamp, clipImg, lerp, put, setSrc, setStyle } from "../lib.js";
import { C, box, fprog, frame, inQuad, jolt, lockup, outCubic, outQuad, outQuint, peeler2, riseEase, settle, slap, wipeEase, zoom } from "./kit.js";
import { TOUCH } from "./shots.js";
import { BADGE, GLASS, table } from "./table.js";
import { badge2, clipFrame } from "./ui.js";

export const name = "b1";
export const from = 0;
export const to = 148 / 30;

const N0 = [-0.756, -0.655]; // the corner lifts toward the fingertips' approach
const N1 = [-0.8, -0.6]; // and the peel turns to leave at the top left
const unit = ([x, y]) => {
  const L = Math.hypot(x, y);
  return [x / L, y / L];
};
const setText = (e, s) => {
  if (e._t !== s) e.textContent = e._t = s;
};
export const caret = (chat, f) => setStyle(chat.caret, "visibility", Math.floor(f + 1e-6) % 30 < 15 ? "visible" : "hidden");

let s1, photo, wordmark, hero, t3, peel, panel, block, lines;

export function init(root) {
  // S1: the product's own ad
  s1 = box(root, "k3-box", 0, 0, 1920, 1080);
  box(s1, "k3-violet", 0, 0, 680, 1080);
  const ph = box(s1, "k3-photo", 680, 0, 1240, 1080);
  photo = clipImg(ph, "r3-ad", 1302, 1134, "");
  Object.assign(photo.style, { left: "-31px", top: "-27px", transformOrigin: "651px 567px" });
  wordmark = lockup(s1, "Sales AI", { size: 128, color: C.paper, x: 114, y: 450, cls: "k3-wordmark" });
  hero = badge2(s1, "hero", { x: 530, y: 598 });

  // S2–S4: the table, the pane on it, the sheet under the pane
  t3 = table(root);
  t3.glass.el.style.transformOrigin = `${GLASS.w / 2}px ${GLASS.h / 2}px`;
  peel = peeler2(t3.glass.el, GLASS.w, GLASS.h, { layer: t3.layer, x: GLASS.x, y: GLASS.y, back: "#f3f2ee", edge: "rgb(255 255 255 / 0.9)", edgeW: 1.5, light: [-0.7, 0.7], margin: 1.6, stiff: 0.72, castO: [10, 34], castB: [6, 16], alpha: 0.26, foot: [10, 0.2] });

  // S3–S4: the violet panel and the line, which slide as one
  panel = box(root, "k3-box", 0, 0, 1920, 1080);
  box(panel, "k3-violet", 0, 0, 640, 1080);
  block = box(panel, "k3-box", 0, 0);
  lines = [["Check", 452], ["what's", 566], ["inside.", 680]].map(([w, base]) => lockup(block, w, { size: 104, color: C.paper, x: 112, y: base - 0.81 * 104 }));
}

export function render(t) {
  const f = frame(t);
  const table1 = f >= 37;
  put(s1, { o: table1 ? 0 : 1 });
  setStyle(t3.world, "visibility", table1 ? "visible" : "hidden");

  if (!table1) {
    setSrc(photo, clipFrame("r3-ad", Math.round(f)));
    put(photo, { s: zoom(1240 / 1302, 1, clamp(f / 36)) });
    settle(wordmark, t, [-2, 0], { xh: 0.53 });
    const b = slap(t, 16, 1.3, 3); // lands on "AI"
    put(hero, { o: b == null ? 0 : 1, s: b ?? 1 });
    put(panel, { o: 0 });
    return;
  }

  // ---- the table: S2 eases in to S3's framing; S3 and S4 hold it ----
  t3.camera(f < 70 ? zoom(0.96, 1, fprog(t, 37, 70)) : 1);
  t3.frame(Math.round(f) - 37);
  caret(t3.sheet.chat, f);
  const g = t3.glass;
  const down = 1.02 - 0.02 * outQuint(fprog(t, 37, 42)); // the pane is set down on the cut
  const jy = jolt(t, TOUCH, 2); // and knocked by the touch
  put(g.el, { s: down, y: jy });
  put(t3.layer, { o: f < 144 ? 1 : 0, y: jy });

  // its interface comes up part by part, then the numbers count, the price prints, the reply types
  const rise = (e, a) => put(e, { o: f >= a - 1e-6 ? 1 : 0, y: 12 * (1 - riseEase(fprog(t, a, a + 5))) });
  rise(g.head, 37);
  rise(g.panel, 38);
  g.kpis.forEach((k, i) => rise(k.el, 38 + i));
  rise(g.plan, 40);
  rise(g.chart, 42);
  rise(g.you, 43);
  rise(g.input, 44);
  rise(g.ai, 45);
  rise(g.you2, 60);
  const c = outQuint(fprog(t, 40, 54));
  g.kpis.forEach((k) => setText(k.value, k.fmt(k.target * (0.82 + 0.18 * c))));
  const pr = outCubic(fprog(t, 40, 44)); // "pay"
  g.print.forEach((e) => setStyle(e, "clip-path", `inset(0 ${((1 - pr) * 100).toFixed(2)}% 0 0)`));
  g.bars.forEach((b, i) => put(b, { sy: Math.max(0.001, outQuint(fprog(t, 43 + i, 48 + i))) }));
  const shown = f < 45 ? 0 : Math.min(g.words.length, 2 * (Math.floor((f - 45) / 2 + 1e-6) + 1));
  g.words.forEach((w, i) => setStyle(w, "visibility", i < shown ? "visible" : "hidden"));
  // the renewal rolls a month on "every" (f52) and on "month?" (f59)
  const MONTHS = ["Dec 1", "Jan 1", "Feb 1"];
  const step = f < 52 ? 0 : f < 59 ? 1 : 2;
  const p = step ? outCubic(fprog(t, step === 1 ? 52 : 59, step === 1 ? 55 : 62)) : 1;
  setText(g.odo[0], MONTHS[Math.max(0, step - 1)]);
  setText(g.odo[1], MONTHS[step]);
  put(g.odo[0], { o: step && p < 1 ? 1 : 0, y: -14 * p });
  put(g.odo[1], { y: 14 * (1 - p) });

  // the badge sits on the pane (set down with it) until the touch; then it pops and flies off, up and right
  if (f < TOUCH * 30 - 1e-6) {
    setStyle(t3.badge, "transform-origin", `${GLASS.x + GLASS.w / 2 - BADGE.x}px ${GLASS.y + GLASS.h / 2 - BADGE.y}px`);
    put(t3.badge, { s: down });
  } else {
    const pop = outQuad(fprog(t, 105, 107));
    const fly = inQuad(fprog(t, 107, 115));
    setStyle(t3.badge, "transform-origin", "50% 50%");
    put(t3.badge, { o: f < 116 ? 1 : 0, s: 1 + 0.14 * pop, x: 260 * fly, y: -420 * fly + jy, rz: 38 * fly });
    setStyle(t3.badge, "box-shadow", `inset 0 0 0 2px #6b4dff, 0 ${(4 + 22 * fly).toFixed(1)}px ${(12 + 18 * fly).toFixed(1)}px rgb(0 0 0 / ${(0.14 - 0.04 * fly).toFixed(3)})`);
  }

  // the pane's bottom-right corner lifts at the touch (f105) and, from H1 (f119), the whole pane peels off
  const C0 = [GLASS.w, GLASS.h];
  let grip = C0, rel;
  // round 4, a stiff sheet: a short lift (170 px in 5 f), held by the fingertips (creeps to 198), then one pull that
  // accelerates (f119-133) and the release carries the whole sheet off the frame, up and left (f133-141)
  if (f >= 105 && f < 119) {
    const d = 170 * outCubic(fprog(t, 105, 110)) + 28 * fprog(t, 110, 118);
    grip = [C0[0] + N0[0] * d, C0[1] + N0[1] * d];
  } else if (f >= 119) {
    const q = fprog(t, 119, 133);
    const d = 198 + 2642 * q ** 2;
    const n = unit([lerp(N0[0], N1[0], q), lerp(N0[1], N1[1], q)]);
    grip = [C0[0] + n[0] * d, C0[1] + n[1] * d];
    const r = inQuad(fprog(t, 133, 141));
    if (r > 0) rel = { q: r, dx: -1300, dy: -800, rot: -14, sc: 1.12 };
  }
  peel(C0, grip, rel);

  // S3: the violet panel slides in over the left third; the line settles on it; panel and line leave at f127
  const pin = outCubic(fprog(t, 70, 74));
  const pout = wipeEase(fprog(t, 127, 140));
  put(panel, { o: f >= 71 && pout < 1 ? 1 : 0, x: -640 * (1 - pin) - 640 * pout });
  lines.forEach((lk, i) => settle(lk, t, [[78], [85], [91]][i]));
  put(block, { y: -8 * fprog(t, 96, 147) });
}
