// 52.64 – 59.50 s (f1580–f1784). "That's one client's team: 5 batches per person to 14, with 90% fewer errors."
// (spec-r4.md §8.7: design-b8 binding, with from = H7, so the first frame is f1580)
// A  f1580–1649  b7's × has filled the frame with green: three lanes of paper batch slips slide right; lane 2 (the one
//                person) takes a new slip on every beat (#398 on the downbeat f1580 … #402 on f1648). The label sits on
//                its ink tab; on "one client's" the highlighter sweeps under ONE CLIENT'S (f1604–f1612).
// B1 f1650–1691  Hard cut on "5": ink 0–1240, green 1240–1920; a giant "5"; lane 2 is now the strip along the bottom,
//                holding exactly five slips at the cut.
// B2 f1692–1722  On "to" the green pushes in to x 820 and shoves the "5"; the outline arrow draws across the seam;
//                "14" rolls up from 5 (f1696–f1704); slips drop 2.8× as often and the belt runs 2.8× as fast.
// C  f1723–1766  On "with" the board re-flows: the green block top right with "5 → 14"; "90%"; once the strip has left,
//                ten paper squares land (f1728–f1733), then pop off one by one, and "fewer errors" settles into the space.
// H8 f1767–1784  On "errors." the tenth square turns orange and from that frame it grows: a slow swell at first, then
//                the orange field that takes the frame. The result line and the label stay on top, on exactly B8_END's
//                pixels (shots.js) from f1776, which b9 redraws on f1785.
import { clamp, lerp, put, setStyle } from "../lib.js";
import { BASE, C, baseTop, box, field, fprog, frame, inCubic, inQuad, jolt, lockup, outCubic, outQuad, outQuint, outlineArrow, settle, slap } from "./kit.js";
import { B8_END, H7, H8 } from "./shots.js";
import { hiLabel } from "./ui.js";

export const name = "b8";
export const from = H7;
export const to = H8;

const px = (v) => `${v.toFixed(2)}px`;
const PITCH = 690; // a slip (660) and its gap (30), design px

// lane 2, the one person: the drop frames (on the beats to f1683, then 2.8× as often from "14") and its slips
const DROPS = [1580, 1597, 1614, 1631, 1648, 1665, 1683, 1696, 1702, 1708, 1714, 1720];
const LANE2 = [[398, 39, "12,640.00"], [399, 41, "13,020.00"], [400, 36, "11,870.00"], [401, 44, "14,310.00"], [402, 38, "12,480.00"], [403, 42, "13,690.00"], [404, 35, "11,410.00"], [405, 40, "13,120.00"], [406, 37, "12,030.00"], [407, 43, "14,060.00"], [408, 34, "11,080.00"], [409, 45, "14,580.00"]];
// lanes 1 and 3, slip k = 0…8 (design-b8 §4.3)
const LANE1 = [[397, 33, "10,890.00"], [394, 38, "12,460.00"], [391, 43, "14,020.00"], [388, 35, "11,340.00"], [385, 40, "12,880.00"], [382, 45, "14,400.00"], [379, 37, "11,770.00"], [376, 42, "13,820.00"], [373, 34, "11,120.00"]];
const LANE3 = [[396, 41, "13,410.00"], [393, 33, "10,720.00"], [390, 38, "12,270.00"], [387, 43, "13,800.00"], [384, 35, "11,160.00"], [381, 40, "13,200.00"], [378, 45, "14,760.00"], [375, 37, "12,060.00"], [372, 42, "13,610.00"]];

// the ten error squares (§4.6): 58 px, bottoms on the baseline 960, left edges 980 + 74.33·i; nine pop, the tenth stays.
// They land from f1728, when the strip leaving on "with" has cleared their row (its top is at y 1017 by then), two a
// frame so the row is whole on f1733 as before, each from 1.25× (SQ_S0)
const SQ = 58, SQ_X = 980, SQ_PITCH = 74.33, SQ_TOP = 902, SQ_AT = 1728, SQ_STEP = 5 / 9, SQ_S0 = 1.25;
const POPS = [1736, 1740, 1744, 1747, 1750, 1753, 1755, 1757, 1759];
const POP_DX = [-40, 30, -60, 50, -30, 60, -50, 40, -20];
const POP_DY = [-260, -300, -240, -320, -280, -260, -300, -240, -280];
const POP_R = [-30, 25, -40, 35, -20, 40, -35, 30, -25];
const CREEP = 1.02; // the board's creep about (960, 540) at f1776, where B8_END stands

// ---------- b8-local helpers (kit-r4.md §8: batchSlip, slipLane, rollNumber, belt, pop, grow) ----------

/** A paper dispatch slip, 660 × 240 design px (design-b8 §4.3): BATCH #n, ■ SENT, a rule, the line items and total. */
function batchSlip(parent, [n, items, total]) {
  return box(parent, "b8-slip", 0, 0, null, null, `<b>BATCH #${n}</b><em><i></i>SENT</em><hr><span>${items} LINE ITEMS · $${total}</span>`);
}

/** Lanes 1 and 3 (§4.4): slip k's left edge is offset + speed·(f − 1579) − 690k, at top y; only slips with
 *  −700 < x < 1940 are drawn. */
function slipLane(parent, { y, items, speed, offset, pitch = PITCH }) {
  const g = box(parent, "b8-box", 0, 0);
  const slips = items.map((it) => batchSlip(g, it));
  return {
    el: g,
    frame(f) {
      slips.forEach((s, k) => {
        const x = offset + speed * (f - 1579) - pitch * k;
        put(s, { o: x > -700 && x < 1940 ? 1 : 0, x, y });
      });
    },
  };
}

/** A belt's travel D(f): piecewise linear through (drops[i], i·pitch), then `after` px per frame. */
function belt(drops, pitch, after) {
  const n = drops.length;
  return (f) => {
    if (f <= drops[0]) return 0;
    for (let i = 1; i < n; i++) if (f <= drops[i]) return pitch * (i - 1 + (f - drops[i - 1]) / (drops[i] - drops[i - 1]));
    return pitch * (n - 1) + after * (f - drops[n - 1]);
  };
}
const D2 = belt(DROPS, PITCH, 115);

/** A square popping off (§4.6): it grows 1 → 1.3 over 2 frames (outQuad), then over 5 frames (inQuad) it flies by
 *  (dx, dy), turns by rot and shrinks to 0. Returns { s, x, y, r }, or null once gone (from at + 7). Not a fade. */
function pop(t, at, { dx, dy, rot, grow = 1.3 }) {
  const f = frame(t);
  if (f >= at + 7 - 1e-6) return null;
  const g = outQuad(fprog(t, at, at + 2)), fl = inQuad(fprog(t, at + 2, at + 7));
  return { s: (1 + (grow - 1) * g) * (1 - fl), x: dx * fl, y: dy * fl, r: rot * fl };
}

/** The full stop's growth (§4.7): side·factor^e, e = 0.15u + 0.85u⁵ with u = (f − a)/(b − a): a steady slow swell
 *  from the first frame (about 3.5% a frame) that runs into the take-over, and exactly side·factor on frame b. */
const grow = (t, a, b, side, factor) => {
  const u = fprog(t, a, b);
  return side * factor ** (u >= 1 ? 1 : 0.15 * u + 0.85 * u ** 5);
};

/**
 * A big-number odometer (§4.5, §7): one overflow-hidden slot per wheel, from base − top·size to base + bottom·size, at
 * x = left + the earlier wheels' advances (em), `widths` em wide; each wheel a strip of .k-type digits at `pitch` em.
 * set(positions, size, left, base): digit i of wheel w has its box top at (top − BASE)·size + (i − positions[w])·pitch
 * in its slot, so the wheels roll and the whole number can re-flow.
 */
function rollNumber(parent, { wheels, advances, widths, pitch = 1.12, top = 0.78, bottom = 0.04 }) {
  const g = box(parent, "b8-box", 0, 0);
  const slots = wheels.map((digits) => {
    const slot = box(g, "b8-slot", 0, 0);
    return { slot, cells: digits.map((d) => box(slot, "k-type b8-digit", 0, 0, null, null, d || "&nbsp;")) };
  });
  return {
    el: g,
    set(pos, size, left, base) {
      let x = left;
      const h = (top + bottom) * size;
      slots.forEach(({ slot, cells }, w) => {
        setStyle(slot, "left", px(x));
        setStyle(slot, "top", px(base - top * size));
        setStyle(slot, "width", px(widths[w] * size));
        setStyle(slot, "height", px(h));
        cells.forEach((c, i) => {
          const y = (top - BASE) * size + (i - pos[w]) * pitch * size;
          setStyle(c, "visibility", y > -size && y < h ? "visible" : "hidden");
          setStyle(c, "font-size", px(size));
          setStyle(c, "top", px(y));
        });
        x += advances[w] * size;
      });
    },
  };
}

/** Puts a kit lockup at `size` px with its box's left edge at `left` and its baseline at `base` (kit baseTop). b9 calls
 *  it with B8_END's numbers, so its first frame draws b8's last on the same pixels. */
export function setLockup(lk, size, left, base) {
  setStyle(lk.el, "font-size", `${size}px`);
  setStyle(lk.el, "left", `${left}px`);
  setStyle(lk.el, "top", `${baseTop(size, base)}px`);
}

/** Beat 8's result line, "90%" and "fewer errors" (paper lockups), in one group, placed as B8_END (shots.js): as b8
 *  leaves it on f1784 and as b9 redraws it on f1785. */
export function resultLine(parent) {
  const el = box(parent, "b8-box", 0, 0);
  const pct = lockup(el, B8_END.pct.text, { size: B8_END.pct.size, color: C.paper, x: B8_END.pct.left, y: baseTop(B8_END.pct.size, B8_END.pct.base) });
  const fewer = lockup(el, B8_END.fewer.text, { size: B8_END.fewer.size, color: C.paper, x: B8_END.fewer.left, y: baseTop(B8_END.fewer.size, B8_END.fewer.base) });
  setLockup(pct, B8_END.pct.size, B8_END.pct.left, B8_END.pct.base);
  setLockup(fewer, B8_END.fewer.size, B8_END.fewer.left, B8_END.fewer.base);
  return { el, pct, fewer };
}

/** A lockup of the result line at the board's creep c (1 → 1.02 about (960, 540) over f1732–f1776), set by size and
 *  position rather than a transform, from B8_END so that at c = 1.02 it is exactly B8_END. */
function placeAt(lk, spec, c) {
  if (c >= CREEP - 1e-9) return setLockup(lk, spec.size, spec.left, spec.base);
  const k = c / CREEP;
  setLockup(lk, spec.size * k, 960 + (spec.left - 960) * k, 540 + (spec.base - 540) * k);
}

let green, lane1, lane2, lane3, slips2, nums, five, arrow, roll, sqBox, sqs, growSq, row, lab;

export function init(root) {
  field(root, C.ink);
  green = box(root, "b8-green", 0, 0, 1920, 1080);
  // A: three lanes in one band that lands from b7's push (1.04 → 1 about (960, 600)); lane 2 also makes B's strip
  lane1 = slipLane(root, { y: 210, items: LANE1, speed: 36, offset: 1420 });
  lane2 = box(root, "b8-box", 0, 0);
  slips2 = LANE2.map((it) => batchSlip(lane2, it));
  lane3 = slipLane(root, { y: 750, items: LANE3, speed: 46, offset: 1150 });
  for (const e of [lane1.el, lane3.el]) setStyle(e, "transform-origin", "960px 600px");
  // the numbers group ("5", the arrow, "14"), one container with the creep
  nums = box(root, "b8-box", 0, 0);
  five = lockup(nums, "5", { size: 640, color: C.paper, x: 425, y: baseTop(640, 840) });
  arrow = outlineArrow(nums, 880, 590, { color: C.paper, stroke: 4, k: 2.5, dir: 1, tail: 560 });
  roll = rollNumber(nums, { wheels: [["", "1"], ["5", "6", "7", "8", "9", "0", "1", "2", "3", "4"]], advances: [0.382, 0], widths: [0.4, 0.7] });
  // the squares, the growth (above them, under the line), the result line, the label group on top
  sqBox = box(root, "b8-box", 0, 0);
  sqs = Array.from({ length: 10 }, () => box(sqBox, "b8-sq", 0, 0));
  growSq = box(root, "b8-grow", 0, 0, 0, 0);
  row = resultLine(root);
  lab = hiLabel(root, B8_END.label.text, { x: B8_END.label.x, y: B8_END.label.y, tab: B8_END.label.tab });
}

export function render(t) {
  const f = frame(t);
  const A = f < 1650 - 1e-6; // the lanes; from the cut on "5" the split
  const u = outCubic(fprog(t, 1723, 1732)); // the re-flow on "with", B → C

  // ---- the green G(f) (§4.1): full frame; x 1240 from the cut; pushed to 820 on "to"; the block (880, 0, 1040, 610) ----
  const gx = A ? 0 : f < 1723 - 1e-6 ? 1240 - 420 * outCubic(fprog(t, 1692, 1698)) : 820 + 60 * u;
  setStyle(green, "left", px(gx));
  setStyle(green, "width", px(1920 - gx));
  setStyle(green, "height", px(1080 - 470 * u));

  // ---- A: the lanes, landing from b7's push (1.04 → 1, f1579–f1584) ----
  const land = 1.04 - 0.04 * outCubic(fprog(t, 1579, 1584));
  for (const L of [lane1, lane3]) {
    put(L.el, { o: A ? 1 : 0, s: land });
    if (A) L.frame(f);
  }
  // lane 2: a slip slapped onto the open slot at x 240 on each drop; the belt D2 carries them one pitch apart; the lane
  // thumps (jolt 8) as each one lands. B: the same lane as the strip along the bottom (0.4, top 924), out on "with".
  const jy = DROPS.reduce((a, d) => a + jolt(t, (d + 3) / 30, 8), 0);
  const strip = !A && f < 1731 - 1e-6;
  if (A) {
    setStyle(lane2, "transform-origin", "960px 600px");
    put(lane2, { s: land });
  } else if (strip) {
    setStyle(lane2, "transform-origin", "0 0");
    put(lane2, { y: 924 + 256 * inCubic(fprog(t, 1723, 1730)), s: 0.4 });
  } else put(lane2, { o: 0 });
  const D = D2(f);
  slips2.forEach((e, i) => {
    const d = DROPS[i];
    const s = slap(t, d, 1.16, 3);
    const x = 240 + D - D2(d);
    const on = s != null && (A ? x > -700 && x < 1940 : 0.4 * x < 1920 && 0.4 * (x + 660) > 0);
    put(e, { o: on && (A || strip) ? 1 : 0, x, y: (A ? 480 : 0) + jy, s: s ?? 1 });
    if (!on) return;
    const q = (f - d) / 3; // the shadow shows only while the slip touches down (frames d, d+1, d+2)
    setStyle(e, "box-shadow", q < 1 ? `0 ${lerp(30, 6, q).toFixed(1)}px ${lerp(50, 12, q).toFixed(1)}px rgb(0 0 0 / 0.28)` : "0 4px 8px rgb(0 0 0 / 0.16)");
  });

  // ---- the numbers group: its creep about (820, 840) in B, back to 1 through the re-flow, then 1 → 1.02 about
  //      (960, 540) in C (continuous: 1 on f1732) ----
  const late = f >= 1733 - 1e-6;
  const cn = f < 1723 - 1e-6 ? 1 + 0.012 * fprog(t, 1651, 1722) : !late ? lerp(1.012, 1, u) : 1 + 0.02 * fprog(t, 1732, 1776);
  setStyle(nums, "transform-origin", late ? "960px 540px" : "820px 840px");
  put(nums, { o: A ? 0 : 1, s: cn });
  // "5": 640 px, ink-left 455, baseline 840; shoved to 120 by the green (f1692–f1698); C: 380 px, baseline 520
  const s5 = lerp(640, 380, u);
  const ink5 = f < 1723 - 1e-6 ? 455 - 335 * outCubic(fprog(t, 1692, 1698)) : 120;
  setLockup(five, s5, ink5 - 0.0469 * s5, lerp(840, 520, u));
  settle(five, t, [1650]);
  // the outline arrow, pointing right across the seam, drawn from its tip on "to" (f1692–f1697); re-flows with u
  put(arrow.el, { o: f >= 1692 - 1e-6 ? 1 : 0 });
  arrow.set({ tip: lerp(880, 1040, u), y: lerp(590, 386, u), k: lerp(2.5, 1.5, u), tail: lerp(560, 362, u), stroke: lerp(4, 3, u) });
  arrow.draw(outQuint(fprog(t, 1692, 1697)));
  // "14": the odometer from f1696 (the ones wheel 5 → 4 by nine steps, done f1704; the tens blank → 1 as it passes 0)
  const s14 = lerp(880, 560, u);
  const p = 9 * outCubic(fprog(t, 1695, 1704));
  put(roll.el, { o: f >= 1696 - 1e-6 ? 1 : 0 });
  roll.set([clamp(p - 4), p], s14, lerp(900, 1080, u) - 0.0156 * s14, lerp(840, 520, u));

  // ---- C: the board's creep about (960, 540), f1732–f1776, then held at 1.02 ----
  const c = 1 + 0.02 * fprog(t, 1732, 1776);
  const cx = (x) => 960 + (x - 960) * c, cy = (y) => 540 + (y - 540) * c;
  // the ten squares: a cascade once the strip has cleared their row (f1728–f1733); nine pop; the tenth stays paper
  // until "errors." (f1767), when the orange growth takes its place
  const H8ON = f >= 1767 - 1e-6;
  sqs.forEach((e, i) => {
    let s = slap(t, SQ_AT + SQ_STEP * i, SQ_S0, 2);
    let mv = { x: 0, y: 0, r: 0 };
    if (s != null && i < 9) {
      const pp = pop(t, POPS[i], { dx: POP_DX[i], dy: POP_DY[i], rot: POP_R[i] });
      if (!pp) s = null;
      else if (f >= POPS[i] - 1e-6) (s = pp.s), (mv = pp);
    }
    if (s == null || H8ON) return put(e, { o: 0 });
    setStyle(e, "left", px(cx(SQ_X + SQ_PITCH * i)));
    setStyle(e, "top", px(cy(SQ_TOP)));
    setStyle(e, "width", px(SQ * c));
    setStyle(e, "height", px(SQ * c));
    put(e, { x: mv.x, y: mv.y, rz: mv.r, s });
  });
  // H8: on "errors." (f1767) the tenth square is the orange full stop, and it is already growing (it is never a still
  // orange square): slowly at first, then until it covers the frame on f1784, under the line and the label. While it
  // swells it keeps its left edge and its foot on the baseline, so its gap to "errors" holds; the take-over lets go of
  // that corner (f1776–f1781) and ends about the square's centre. From f1776 c = CREEP, so f1784 stands where it
  // always did.
  if (H8ON) {
    const x0 = cx(SQ_X + SQ_PITCH * 9 + SQ / 2), y0 = cy(SQ_TOP + SQ / 2);
    const side0 = SQ * c;
    const side = grow(t, 1766, 1784, side0, (2 * Math.max(x0, 1920 - x0, y0, 1080 - y0)) / side0);
    const off = ((1 - fprog(t, 1775, 1781) ** 2) * (side - side0)) / 2;
    put(growSq, {});
    setStyle(growSq, "left", px(x0 - side / 2 + off));
    setStyle(growSq, "top", px(y0 - side / 2 - off));
    setStyle(growSq, "width", px(side));
    setStyle(growSq, "height", px(side));
  } else put(growSq, { o: 0 });
  // the result line: "90%" settles on f1732, "fewer" on f1758, "errors" on f1767; at the creep's end it is B8_END
  put(row.el, { o: f >= 1732 - 1e-6 ? 1 : 0 });
  placeAt(row.pct, B8_END.pct, c);
  placeAt(row.fewer, B8_END.fewer, c);
  settle(row.pct, t, [1732]);
  settle(row.fewer, t, [1758, 1767]);

  // ---- the label on its ink tab, the beat's fixed point; the highlighter under ONE CLIENT'S on "one" (f1604–f1612) ----
  lab.set(f >= 1604 - 1e-6 ? outCubic(fprog(t, 1604, 1612)) : null);
}
