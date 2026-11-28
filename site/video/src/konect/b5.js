// 24.57 – 32.07 s (f737–f962, fully seen from f762). "Konect has no dashboard. Same AI, and we say so, connected
// straight to the systems you already run." (spec-r4.md §8.4; design-b5, binding)
// S1 f737–773  The crowd: an ink desktop buried in six real windows (1.5x), cut by the frame and creeping. Drawn from
//              f737 under b4's black sheet; b4 yanks the sheet off f757–f762. A mail arrives (f760), the cell ring moves
//              (f766), a toggle flips (f770).
// S2 f774–824  On "Konect" the chat card lands with its green slab (the film's first green) and shoves CRM and the
//              Inbox aside; Export is dismissed on "no" (f791); Sales AI drops off the frame on "dashboard." (f798).
// S3 f825–894  From the downbeat, one window a beat lifts, folds in half twice as a stiff sheet (away from us, so its
//              own face, title bar and name stay in view: never a blank back) and drops into the card as a row; the
//              real hand (r4-thumb) is uncovered underneath.
// S4 f895–962  Cut on "connected" to paper: the tile, "All of this → one chat.", the rows ripple to CONNECTED, fold
//              into one line, and the first message types in. line5() is exported for b6, which redraws the line.
import { clamp, mix, put, setStyle } from "../lib.js";
import { C, baseTop, box, caretOn, field, fprog, frame, inOut, inQuad, jolt, label, lockup, outCubic, outQuint, outlineArrow, riseEase, settle, slap, tile, typedChars, typedWords, zoom } from "./kit.js";
import { H5 } from "./shots.js";
import { chat5 } from "./ui.js";

export const name = "b5";
export const from = 737 / 30;
export const to = H5;

// ---------- the windows (design-b5 §3.3: design size, shown at 1.5 about the top-left) ----------

const K15 = 1.5;
const CRM = [["Northwind Ltd", "Active", "$84,000"], ["Halden &amp; Co", "Renewal", "$61,500"], ["Brightwater Foods", "Active", "$38,200"], ["Kestrel Freight", "At risk", "$27,900"]];
const SHEET = [["Batch", "Items", "Total"], ["#399", "41", "$13,020"], ["#400", "36", "$11,870"], ["#401", "44", "$14,310"], ["#402", "38", "$12,480"]];
const TOGGLES = [["Invoices: send", 1], ["Invoices: approve", 0], ["Payments: release", 1], ["Exports: bulk", 0]];
const MAIL = [["Dana Ortiz", "RE: Batch #402 invoice", "Can you send it today?"], ["Finance", "Month-end close", "Approvals due Friday"], ["Sales AI", "Your seat count changed", "25 seats · $1,225 / month"]];
const BARS = [42, 55, 48, 61, 58, 70, 66, 74];

/** A window's body; `final` draws the state it has once S1's events are over (the copies that fold use it). */
function body(key, final) {
  if (key === "sheet") {
    return `<table class="k-win-sheet b5-sheet"><tr><th></th><th>A</th><th>B</th><th>C</th></tr>${SHEET.map((r, i) => `<tr class="${i === 4 ? "hl" : ""}"><th>${i + 1}</th>${r.map((c, j) => `<td class="${i === 4 && j === (final ? 2 : 1) ? "sel" : ""}">${c}</td>`).join("")}</tr>`).join("")}</table>`;
  }
  if (key === "crm") return `<table class="b5-crm"><tr><th>Account</th><th>Status</th><th>ARR</th></tr>${CRM.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  if (key === "admin") return `<div class="b5-sub">Ops team · 25 seats</div>${TOGGLES.map(([r, on], i) => `<div class="k-win-toggle b5-tog"><span>${r}</span><i class="${on || (final && i === 1) ? "on" : ""}"><em></em></i></div>`).join("")}`;
  if (key === "sales") return `<div class="k-win-kpis"><div><span>Pipeline</span><b>$1.24M</b></div><div><span>Win rate</span><b>23.4%</b></div></div><div class="k-win-bars b5-bars">${BARS.map((v) => `<i style="height:${v * 1.6}px"></i>`).join("")}</div>`;
  if (key === "email") return `<div class="b5-list">${MAIL.map(([a, b, c], i) => `<div class="k-win-mail b5-mail${i === 0 ? " new" : ""}"><b>${a}</b><span>${b}</span><small>${c}</small></div>`).join("")}</div>`;
  return `<div class="k-win-export b5-export"><div><span>Format</span><b>CSV</b></div><div><span>Rows</span><b>38</b></div><div><span>Destination</span><b>Billing</b></div><footer><i>Cancel</i><b>Export</b></footer></div>`;
}
const winHTML = (wd, final = false) => `<header><i></i><i></i><i></i><b>${wd.title}</b></header><div class="k-win-body">${body(wd.key, final)}</div>`;

// back to front. at: screen top-left at f757; creep: px per frame until the window leaves; shove: on "Konect"
// (f774–f778); fold: the frame its lift starts (S3), landing as chat row `row` 17 frames later; cx, cy: where its two
// creases run (design px; half-way unless given), set between columns and rows so that a crease cuts no word and the
// packet (the window's top-left cx × cy) holds the whole title and whole rows.
// The cluster is placed so that the frame's edges cut no word either: the top row's title bars are whole just inside
// the top edge (also while they lift and fold; they creep sideways only), the Admin panel's rows start inside the left
// edge, the bottom row runs off the bottom (the edge falls between the Inbox's second and third mail), and the Inbox
// is narrow enough to stop short of the chat card, whose foot (y 970) it would otherwise show under.
const WINS = [
  { key: "sheet", title: "Batches.xlsx", w: 640, h: 400, at: [-100, 0], creep: [-0.15, 0], fold: 860, row: 2, cx: 350, cy: 216 },
  { key: "crm", title: "CRM · Accounts", w: 620, h: 380, at: [450, -4], creep: [0.12, 0], shove: [-160, 0], fold: 825, row: 0, cy: 213 },
  { key: "admin", title: "Admin panel · Permissions", w: 560, h: 360, at: [0, 560], creep: [-0.12, 0.1], fold: 843, row: 1, cx: 374, cy: 212 },
  { key: "sales", title: "Sales AI · Overview", w: 600, h: 370, at: [600, 364], creep: [0.1, 0.12] },
  { key: "email", title: "Inbox", w: 440, h: 360, at: [1290, 638], creep: [0.06, 0.1], shove: [-732, 0], fold: 877, row: 3, cx: 284 },
  { key: "export", title: "Export", w: 560, h: 300, at: [880, 454], creep: [0, -0.06] }, // wide enough to cover the Inbox's first mail
].map((wd) => ({ cx: wd.w / 2, cy: wd.h / 2, ...wd }));
const LANDS = [842, 860, 877, 894]; // row i lands on fold + 17
const RIPPLE = [895, 899, 903, 907]; // "connected": each marker turns green
const CROWD_O = [960, 540]; // the crowd's slow scale 1 → 1.006 (f737–f824) is about the frame's centre
const PERSP = 800; // screen px (design-b5 §3.4)

const crowdK = (t) => 1 + 0.006 * fprog(t, 737, 824);
/** A window's top-left before the crowd's scale: its f757 spot, the creep, the shove and the jolt on "Konect". */
function spot(o, t) {
  const n = frame(t) - 757, sh = outCubic(fprog(t, 774, 778));
  return [o.at[0] + o.creep[0] * n + (o.shove ? o.shove[0] * sh : 0) + jolt(t, 774 / 30, -6), o.at[1] + o.creep[1] * n + (o.shove ? o.shove[1] * sh : 0)];
}
/** The window's centre on screen, with the crowd at scale K about the frame's centre. */
const centre = (o, [x, y], K) => [CROWD_O[0] + K * (x + (K15 * o.w) / 2 - CROWD_O[0]), CROWD_O[1] + K * (y + (K15 * o.h) / 2 - CROWD_O[1])];

const RING = 2; // the window's outer ring (.k-win's box-shadow), kept on a part's free sides
/**
 * One flat piece of a window: the rect (x, y, ww, hh2) of a copy of it (its final state), clipped. `at` puts the
 * piece's top-left somewhere else than (x, y); creaseR / creaseB draw the 3 px crease line inside its right / bottom
 * edge, where the sheet is folded.
 */
function part(parent, wd, x, y, ww, hh2, { at = [x, y], creaseR = false, creaseB = false } = {}) {
  const { w, h } = wd;
  const l = x === 0 ? RING : 0, t = y === 0 ? RING : 0, r = x + ww === w ? RING : 0, b = y + hh2 === h ? RING : 0;
  const e = box(parent, "b5-half", at[0] - l, at[1] - t, ww + l + r, hh2 + t + b);
  box(e, "k-win b5-copy", l - x, t - y, w, h, winHTML(wd, true));
  if (creaseR) box(e, "b5-crease", l + ww - 3, t, 3, hh2);
  if (creaseB) box(e, "b5-crease", l, t + hh2 - 3, ww, 3);
  return e;
}

/**
 * The fold (design-b5 §3.4, b5-local fold2), turned away from us so that only the window's own face is ever seen: no
 * back, no shading. The left part stays while the right part swings back about the vertical crease (x = cx) until it
 * is edge-on and gone behind it; then the packet's top part stays while its bottom part swings back about the
 * horizontal crease (y = cy). What is left is the window's top-left cx × cy, title bar and name on it: the packet
 * that drops into the card. The parts that swing are the smaller ones, so they hide wholly behind. Every moving part
 * is a flat clip of the window with perspective() in its own transform and its origin on the crease's midpoint, so the
 * vanishing point sits there and nothing depends on 3D sorting.
 */
function fold2(wrap, wd) {
  const { w, h, cx, cy } = wd;
  const L = part(wrap, wd, 0, 0, cx, h, { creaseR: true });
  const Rf = part(wrap, wd, cx, 0, w - cx, h);
  Rf.style.transformOrigin = "0 50%";
  const Top = part(wrap, wd, 0, 0, cx, cy, { creaseR: true, creaseB: true });
  const Bf = part(wrap, wd, 0, cy, cx, h - cy, { creaseR: true });
  Bf.style.transformOrigin = "50% 0";
  const parts = [L, Rf, Top, Bf];
  // the angle at which a swinging part is foreshortened to 1 − p of its size, so its edge closes at the eased rate
  const swing = (p) => (Math.acos(1 - clamp(p)) * 180) / Math.PI;
  return {
    parts,
    /** p1, p2: the two folds' eased progress (0..1); persp: the perspective in the window's local px */
    set(p1, p2, persp) {
      const P = `perspective(${persp.toFixed(2)}px)`;
      const fold1 = p2 <= 0;
      put(L, { o: fold1 ? 1 : 0 });
      put(Rf, { o: fold1 && p1 < 1 ? 1 : 0, raw: `${P} rotateY(${swing(p1).toFixed(3)}deg)` });
      put(Top, { o: fold1 ? 0 : 1 });
      put(Bf, { o: !fold1 && p2 < 1 ? 1 : 0, raw: `${P} rotateX(${(-swing(p2)).toFixed(3)}deg)` });
    },
    hide() {
      for (const e of parts) put(e, { o: 0 });
    },
  };
}

/** The drop's arc (b5-local arcTo): a quadratic Bézier from P0 to P1 with its control 0.6 of the way across, lifted. */
function arcTo(p, P0, P1, { lift = 160 } = {}) {
  const c = [P0[0] + 0.6 * (P1[0] - P0[0]), Math.min(P0[1], P1[1]) - lift];
  const u = 1 - p;
  return [u * u * P0[0] + 2 * u * p * c[0] + p * p * P1[0], u * u * P0[1] + 2 * u * p * c[1] + p * p * P1[1]];
}

// ---------- the line (S4), exported for b6 ----------

/**
 * "All of this → one chat." (spec-r4.md §8.4.7): Space Grotesk 360, 88 px, ink, baseline 880 (baseTop); "All of this"
 * from x 120, the film's outline arrow (kit outlineArrow, as b2's, b8's and b9's) from 512.4 to its tip at 624.4 on
 * y 856.6, scaled to the 88 px line (k 0.846: b9's arrow beside 104 px type is k 1), "one chat." from x 649. render(t)
 * settles "All of this" on f895, draws the arrow f899–f905, settles "one chat." on f907 and creeps the block y −6 over
 * f895–f962. b6 draws it at its f962 position with render(962 / 30).
 */
export function line5(root) {
  const block = box(root, "b5-line", 0, 0);
  const top = baseTop(88, 880);
  const a = lockup(block, "All of this", { size: 88, color: C.ink, x: 120, y: top });
  const ar = outlineArrow(block, 624.4, 856.6, { color: C.ink, stroke: 2.5, k: 88 / 104, dir: 1, tail: 512.4 });
  const b = lockup(block, "one chat.", { size: 88, color: C.ink, x: 649, y: top });
  return {
    el: block, a, b, arrow: ar,
    render(t) {
      const f = frame(t);
      settle(a, t, [895, 895, 895]);
      put(ar.el, { o: f >= 899 - 1e-6 ? 1 : 0 });
      ar.draw(outQuint(fprog(t, 899, 905)));
      settle(b, t, [907, 907]);
      put(block, { y: -6 * fprog(t, 895, 962) });
    },
  };
}

// ---------- the scene ----------

let ground, thumb, crowd, wins, line, chat, drops, tag;

export function init(root) {
  ground = field(root, C.ink);
  // the real hand: under every window, uncovered by the folds; clip frame k = f − 827 (spec D5)
  thumb = tile(root, "r4-thumb", { x: 120, y: 120, w: 1040, h: 600, radius: 24, size: [1040, 600], start: 827 / 30 });
  crowd = box(root, "b5-crowd", 0, 0);
  wins = WINS.map((wd, i) => {
    const wrap = box(crowd, "b5-win", 0, 0, wd.w, wd.h);
    wrap.style.transformOrigin = `${wd.w / 2}px ${wd.h / 2}px`;
    wrap.style.zIndex = String(i + 1);
    const whole = box(wrap, `k-win b5-live b5-live--${wd.key}`, 0, 0, wd.w, wd.h, winHTML(wd));
    const o = { ...wd, wrap, whole, z: i + 1 };
    if (wd.key === "sheet") o.cells = [...whole.querySelectorAll("tr.hl td")].slice(1, 3); // B5, C5
    if (wd.key === "admin") {
      o.track = whole.querySelectorAll(".b5-tog i")[1];
      o.knob = o.track.querySelector("em");
    }
    if (wd.key === "email") {
      o.list = whole.querySelector(".b5-list");
      o.fresh = whole.querySelector(".b5-mail.new");
      o.shift = o.fresh.offsetHeight; // the new row's height: the others move down by it
    }
    if (wd.key === "export") o.cancel = whole.querySelector("footer i");
    if (wd.fold) o.folder = fold2(wrap, wd);
    return o;
  });
  line = line5(root);
  chat = chat5(root, { x: 1240, y: 190, w: 500, h: 780 }); // y 190–970, the composer at y 840–936 (b6 takes it from there)
  // the packets drop into the card: above it, in screen px. Each is the window's top-left cx × cy, as fold 2 leaves
  // it (its title bar and name on it), placed and scaled about its own centre
  const layer = box(root, "b5-layer", 0, 0);
  drops = {};
  for (const o of wins) if (o.fold) {
    const e = part(layer, o, 0, 0, o.cx, o.cy, { at: [-o.cx / 2, -o.cy / 2], creaseR: true, creaseB: true });
    e.classList.add("b5-win"); // the copy's b5 rules hang off .b5-win
    e.style.transformOrigin = `${RING + o.cx / 2}px ${RING + o.cy / 2}px`;
    drops[o.key] = e;
  }
  tag = label(root, "Illustration", { x: 1800, y: 96, color: C.paper, align: "right" });
}

export function render(t) {
  const f = frame(t);
  const paper = f >= 895; // S4: the cut on "connected"
  setStyle(ground, "background", paper ? C.paper : C.ink);

  // ---- the tile: hidden until the first fold can uncover it ----
  put(thumb.el, { o: f >= 826 - 1e-6 ? 1 : 0 });
  if (f >= 826 - 1e-6) thumb.frame(t);

  // ---- the crowd ----
  const K = crowdK(t);
  for (const o of wins) {
    const [x, sy] = spot(o, t);
    let y = sy, ls = 1, rz = 0, on = true;
    if (o.key === "export") {
      ls = 1 - 0.04 * outCubic(fprog(t, 792, 794));
      on = f < 795;
      setStyle(o.cancel, "background", f >= 791 && f < 793 ? "#e4e2dc" : "transparent");
    }
    if (o.key === "sales") {
      const q = inQuad(fprog(t, 798, 811));
      y += 1300 * q;
      rz = -6 * q;
      on = f < 811;
    }
    if (o.key === "email") {
      // f760: the new mail slides in at the top, the other rows moving down by its height (outCubic, 4 f)
      put(o.fresh, { o: f >= 760 ? 1 : 0 });
      put(o.list, { y: -o.shift * (1 - outCubic(fprog(t, 760, 764))) });
    }
    if (o.key === "sheet") {
      const c5 = f >= 766; // the cell ring jumps from B5 to C5 ($12,480)
      o.cells[0].classList.toggle("sel", !c5);
      o.cells[1].classList.toggle("sel", c5);
    }
    if (o.key === "admin") {
      // f770: "Invoices: approve" flips on, its knob sliding 26 design px over 3 f
      const p = outCubic(fprog(t, 770, 773));
      setStyle(o.knob, "left", `${(4 + 26 * p).toFixed(2)}px`);
      setStyle(o.track, "background", f >= 770 ? mix("#d4d1c9", "#1a1a1a", p) : "#d4d1c9");
    }
    let p1 = 0, p2 = 0, mode = "whole";
    if (o.fold) {
      const s = o.fold;
      if (f >= s) {
        ls = 1 + 0.03 * outCubic(fprog(t, s, s + 2)); // the lift, held through the folds
        p1 = inOut(fprog(t, s + 2, s + 7));
        p2 = inOut(fprog(t, s + 7, s + 11));
        mode = f < s + 2 ? "whole" : f < s + 11 ? "fold" : "gone";
      }
      setStyle(o.wrap, "z-index", f >= s ? "7" : String(o.z));
      if (mode === "gone") on = false;
    }
    // screen = Q + S·R(rz)·(local − its centre), Q the window's centre on screen (its origin is the centre)
    const Q = centre(o, [x, y], K);
    const S = K * K15 * ls;
    put(o.wrap, { o: on ? 1 : 0, x: Q[0] - o.w / 2, y: Q[1] - o.h / 2, s: S, rz });
    if (!on) continue;
    put(o.whole, { o: mode === "whole" ? 1 : 0 });
    if (o.folder) {
      if (mode === "fold") o.folder.set(p1, p2, PERSP / S);
      else o.folder.hide();
    }
  }

  // ---- the drops: each packet arcs from where fold 2 left it into its row's marker (inQuad), shrinking to 22 px ----
  for (const o of wins) {
    if (!o.fold) continue;
    const s = o.fold, e = drops[o.key];
    if (f < s + 11 || f >= s + 17) {
      put(e, { o: 0 });
      continue;
    }
    // the packet is the window's top-left cx × cy, lifted 1.03: its centre and width where fold 2 left it (s + 11)
    const t0 = (s + 11) / 30;
    const S0 = crowdK(t0) * K15 * 1.03;
    const Q0 = centre(o, spot(o, t0), crowdK(t0));
    const P0 = [Q0[0] - (S0 * (o.w - o.cx)) / 2, Q0[1] - (S0 * (o.h - o.cy)) / 2];
    const P1 = [1287, 405 + 86 * o.row]; // row i's marker on the card
    const u = inQuad(fprog(t, s + 11, s + 17));
    const [px, py] = arcTo(u, P0, P1);
    put(e, { x: px, y: py, s: zoom(S0 * o.cx, 22, u) / o.cx });
  }

  // ---- the chat card (from "Konect", f774) ----
  const cs = slap(t, 774, 1.06, 3);
  const jy = LANDS.reduce((a, l) => a + jolt(t, l / 30, 5), 0);
  put(chat.el, { o: cs == null ? 0 : 1, s: cs ?? 1, y: jy });
  if (cs != null) {
    const is = slap(t, 774, 1.3, 3);
    put(chat.icon, { s: is ?? 1 });
    chat.subText(typedChars(f, 825, 13, 1, 2)); // "Same": two characters a frame, complete on f831
    chat.highlight(clamp((f - 866) / 7)); // "say … so,"
    put(chat.empty, { o: f < 842 ? 1 : 0 });
    chat.rows.forEach((r, i) => {
      const land = LANDS[i], rip = RIPPLE[i];
      chat.rowState(i, f < land ? "hidden" : f < rip ? "linking" : "connected");
      if (f < land) return;
      put(r.marker, { s: (f >= rip ? slap(t, rip, 1.25, 2) : slap(t, land, 1.3, 3)) ?? 1 });
      const ry = 8 * (1 - riseEase(fprog(t, land, land + 5)));
      put(r.name, { y: ry });
      put(r.status, { y: ry });
    });
    chat.compress(f >= 938 ? fprog(t, 938, 946) : null); // "you": linear progress (ui eases it)
    chat.msg(typedWords(f, 944, 13)); // "already": two words every 2 frames, complete on f956
    setStyle(chat.caret, "visibility", f >= 957 && caretOn(f) ? "visible" : "hidden");
  }

  // ---- the line (S4) ----
  if (paper) line.render(t);
  else put(line.el, { o: 0 });

  // ---- the label: paper on ink, then ink on paper ----
  put(tag, { o: f >= 774 ? 1 : 0 });
  setStyle(tag, "color", paper ? C.ink : C.paper);
}
