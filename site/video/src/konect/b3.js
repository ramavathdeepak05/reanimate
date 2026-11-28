// 9.21 – 16.07 s (frames f277–f482). "They rent the AI, put a dashboard on top, and bill you per seat. For something
// you could have used yourself." (spec-r4.md §8.2, design-b3)
// S7   f277–284  The plain chat card beat 2 leaves on ink turns over (rotateY 0 → 180°) while the camera pushes in
//                ×2.15: its back is Sales AI's bill. Ink to f279, Sales AI's violet from the edge-on frame f280.
// S7a  f285–311  Row 01: "Rent it." lands and prints the row.
// S7b  f312–359  A glide down to row 02; "Rebrand it." lands.
// S7c  f360–430  A pull back to the whole bill: "Bill you." lands and the total prints, the 25 seats light on "per",
//                the PER SEAT seal lands on "seat.", the renewal rolls Feb 1 → Mar 1 on the beat f414.
// S8   f431–473  The split: the bill slides into a violet column and real hands typing slide in at the right
//                (r4-b3-keys); the highlighter marks row 01; the plain AI's message pill bridges the seam and types.
// S8d  f474–482  The dive into row 02's thumbnail (dash4 at 0.05): f482 is the dashboard at exactly 1:1 (H3).
import { clamp, put, setStyle, show } from "../lib.js";
import { C, box, cam2, camKeys, caretOn, diveTo, field, fprog, frame, inOut, inQuad, jolt, outCubic, printReveal, slap, tile, typedWords } from "./kit.js";
import { H2, H3 } from "./shots.js";
import { dash4, plainChat2 } from "./ui.js";

export const name = "b3";
export const from = H2;
export const to = H3;

const VIOLET = "#6b4dff";

// camera keys (spec §8.2.9): screen = S + k·(local − P) for the invoice's local px; k by zoom, P and S by lerp, with the
// arriving segment's ease. f430–f431 is a hold.
const KEYS = [
  { f: 276, k: 1, P: [440, 330], S: [560, 480] },
  { f: 284, k: 2.15, P: [440, 200], S: [960, 540], ease: inOut },
  { f: 312, k: 2.22, P: [440, 200], S: [948, 536] },
  { f: 320, k: 1.9, P: [440, 296], S: [960, 540], ease: inOut },
  { f: 360, k: 1.96, P: [440, 296], S: [944, 532] },
  { f: 368, k: 1.7, P: [440, 330], S: [960, 548], ease: inOut },
  { f: 430, k: 1.8, P: [440, 330], S: [938, 540] },
  { f: 431, k: 1.8, P: [440, 330], S: [938, 540] },
  { f: 441, k: 1.16, P: [440, 330], S: [676, 540], ease: outCubic },
  { f: 473, k: 1.178, P: [440, 330], S: [670, 538] },
];
const C473 = camKeys(KEYS, 473);
/** Row 02's thumbnail in invoice px: the dive's target (dash4 at 0.05 fills it). */
export const DASH_THUMB = [84, 236, 96, 54];
/** The camera at film frame f: the key table to f473, then the dive, exact at f482 (k 20, the thumbnail at 0,0). */
export const camAt = (f) => (f <= 473 ? camKeys(KEYS, f) : diveTo(C473, DASH_THUMB, f, 473, 482, inQuad));

// the stamps (spec §8.2.6): centre and rotation in invoice px, slap(t, at, s0, n); each lands on at + n. At 78 px
// (box 105 px tall) and this pitch a stamp laps only the padding under the one above it, never its letters, and
// "Rent it." clears the header's last line; each covers the whole of its row's right-hand figure (x 712–832)
const STAMP_SIZE = 78;
const STAMPS = [
  { text: "Rent it.", color: C.ink, cx: 692, cy: 166, rot: -6, at: 280, s0: 1.7, n: 5 },
  { text: "Rebrand it.", color: C.ink, cx: 644, cy: 275, rot: 3, at: 320, s0: 1.6, n: 3 },
  { text: "Bill you.", color: C.orange, cx: 688, cy: 380, rot: -4, at: 368, s0: 1.6, n: 3 },
];
const SEAL = { cx: 236, cy: 506, d: 184 }; // clear of the last row above it and of the footer under it
const LANDS = STAMPS.map((s) => s.at + s.n); // f285, f323, f371: each prints its row
const PILL = { x: 680, y: 904, w: 1060, h: 96 }; // under the invoice's footer lines, across its bottom edge
const PILL_WORDS = "Draft a follow-up to the client about the late invoice.".split(" ");

let fld, panel, cam, persp, flipper, front, chat, inv, stampEls, seal, pill, pillLocal, landing;

// ---------- b3-local builders (kit-r4.md §8: invoice, stampLabel, perSeatSeal, messagePill, odo) ----------

/** The invoice, the card's back (design-b3 §5.3, 880 x 660 invoice px): every row, the due label and the total in a
 *  pending grey with an ink copy above that prints; the thumbnails; the seats; the renewal odometer. */
function invoice(parent) {
  const back = box(parent, "b3-face b3-back", 0, 0, 880, 660);
  box(back, "b3-ring", 48, 39, 30, 30);
  box(back, "b3-brand", 90, 40, null, null, "Sales AI");
  box(back, "b3-inv", 0, 39, 832, null, "INVOICE");
  box(back, "b3-no", 0, 76, 832, null, "No. 0042 · TEAM PLAN · MONTHLY");
  box(back, "b3-rule", 48, 104, 784, 3);
  const ROWS = [
    { idx: "01", lab: "AI MODEL", desc: `<span class="b3-hl">Rented from a provider</span>`, amt: "INCLUDED" },
    { idx: "02", lab: "DASHBOARD", desc: "Put on top", amt: "INCLUDED" },
    { idx: "03", lab: "SEATS", desc: `25 × <b class="b3-uline">$49.00 per seat</b>`, amt: "$1,225.00", money: true },
  ];
  const rows = ROWS.map((r, i) => {
    const y0 = 107 + 104 * i;
    box(back, "b3-idx", 48, y0 + 45, null, null, r.idx);
    const th = box(back, "b3-thumb", 84, y0 + 25, 96, 54);
    const mk = (cls) => {
      const g = box(back, `b3-row${cls}`, 0, y0, 880, 104);
      box(g, "b3-lab", 204, 25, null, null, r.lab);
      box(g, "b3-desc", 204, 59, null, null, r.desc);
      box(g, `b3-amt${r.money ? " money" : ""}`, 0, r.money ? 38 : 41, 832, null, r.amt);
      return g;
    };
    mk(" b3-ghost");
    const ink = mk("");
    box(back, "b3-hair", 48, y0 + 104, 784, 2);
    return { th, ink };
  });
  // 01: the plain chat itself (the card's own front, at 0.1091, cropped); 02: Sales AI's dashboard, dash4 at 0.05 (the
  // dive's target, the same component as beat 4's full frame); 03: no frame, the 25 seats
  const chatIn = box(rows[0].th, "b3-thumbin", 0, -1, 880, 660);
  chatIn.style.transform = "scale(0.1091)";
  const miniChat = plainChat2(chatIn, { backing: "card" });
  miniChat.reply.style.backgroundSize = "100% 100%";
  const rim1 = box(rows[0].th, "b3-rim", 0, 0, 96, 54);
  const dashIn = box(rows[1].th, "b3-thumbin", 0, 0, 1920, 1080);
  dashIn.style.transform = "scale(0.05)";
  const dash = dash4(dashIn);
  dash.reset();
  const rim2 = box(rows[1].th, "b3-rim", 0, 0, 96, 54);
  rows[2].th.classList.add("b3-thumb--seats");
  const grid = box(rows[2].th, "b3-seats", 21, 0, null, null, "<i></i>".repeat(25));
  box(back, "b3-due b3-ghost", 0, 448, 832, null, "DUE EVERY MONTH");
  const due = box(back, "b3-due", 0, 448, 832, null, "DUE EVERY MONTH");
  box(back, "b3-total b3-ghost", 0, 478, 832, null, "$1,225.00");
  const total = box(back, "b3-total", 0, 478, 832, null, "$1,225.00");
  box(back, "b3-foot", 48, 608, null, null, "Billed per seat, monthly");
  const renew = box(back, "b3-foot b3-renew", 0, 607, 832, 20, `<span>Auto-renews </span><i class="b3-odo"><em>Feb 1</em><em>Mar 1</em></i>`);
  const slot = renew.querySelector(".b3-odo");
  const odo = [...slot.children];
  slot.style.width = `${Math.ceil(Math.max(...odo.map((e) => e.offsetWidth)))}px`;
  return {
    el: back, rows, dash, rims: [rim1, rim2], due, total, odo,
    seats: [...grid.children],
    hl: back.querySelector(".b3-row:not(.b3-ghost) .b3-hl"),
    uline: back.querySelector(".b3-row:not(.b3-ghost) .b3-uline"),
  };
}

/** A stamp-label (design-b3 §5.4): Space Grotesk 360 on a paper ground, framed in its own colour. */
function stampLabel(parent, text, { size = 96, color = C.ink } = {}) {
  const e = box(parent, "b3-stamp", 0, 0, null, null, text);
  e.style.fontSize = `${size}px`;
  e.style.color = color;
  return e;
}

/** The PER SEAT seal (design-b3 §5.5): orange rings, ink type, a transparent ground. The ring's text closes on itself:
 *  39 characters (the last a no-break space after the dot) at 9.9 + 2.15 px fill the 471 px path once. */
function perSeatSeal(parent, { d = 200 } = {}) {
  return box(parent, "b3-seal", 0, 0, d, d, `<svg width="${d}" height="${d}" viewBox="0 0 200 200"><defs><path id="b3-seal-ring" d="M100,100 m-75,0 a75,75 0 1,1 150,0 a75,75 0 1,1 -150,0"/></defs><circle cx="100" cy="100" r="96" fill="none" stroke="${C.orange}" stroke-width="6"/><circle cx="100" cy="100" r="56" fill="none" stroke="${C.orange}" stroke-width="3"/><text font-family="JetBrains Mono" font-weight="500" font-size="16.5" letter-spacing="2.15" fill="${C.ink}"><textPath href="#b3-seal-ring">BILLED MONTHLY · 25 SEATS · $49 EACH ·&#160;</textPath></text><text x="100" y="95" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="25" letter-spacing="2" fill="${C.ink}">PER</text><text x="100" y="124" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="25" letter-spacing="2" fill="${C.ink}">SEAT</text></svg>`);
}

/** The plain AI's message bar (design-b3 §5.9), a pill that bridges the footage seam (data-bridge for the audit). */
function messagePill(parent, { x = PILL.x, y = PILL.y, w = PILL.w, label = "AI MODEL" } = {}) {
  const e = box(parent, "b3-pill", x, y, w, PILL.h, `<i class="b3-psq"></i><span class="b3-plab">${label}</span><span class="b3-ptxt"></span><i class="b3-pcaret"></i><i class="b3-psend"></i>`);
  e.dataset.bridge = "";
  const [, , txt, caret, send] = e.children;
  return { el: e, txt, caret, send, n: -1 };
}

export function init(root) {
  fld = field(root, C.ink);
  // the footage panel: screen space at 100%, under the camera so the diving bill covers it
  panel = tile(root, "r4-b3-keys", { x: 1240, y: 0, w: 680, h: 1080, radius: 0, size: [680, 1080], start: 431 / 30 });
  // the camera: the flipper (the plain chat in front, the invoice behind) and the stamps in the invoice's plane
  cam = box(root, "b3-cam", 0, 0, 880, 660);
  persp = box(cam, "b3-persp", 0, 0, 880, 660);
  flipper = box(persp, "b3-flipper", 0, 0, 880, 660);
  front = box(flipper, "b3-face b3-front", 0, 0, 880, 660);
  chat = plainChat2(front, { backing: "card" });
  chat.reply.style.backgroundSize = "100% 100%";
  inv = invoice(flipper);
  const stamps = box(cam, "b3-stamps", 0, 0, 880, 660);
  stampEls = STAMPS.map((s) => {
    const e = stampLabel(stamps, s.text, { size: STAMP_SIZE, color: s.color });
    return { ...s, el: e, w: e.offsetWidth, h: e.offsetHeight };
  });
  seal = perSeatSeal(stamps, { d: SEAL.d });
  pill = messagePill(root);
  // from f474 the pill rides the camera: its centre in invoice px, taken at f473
  pillLocal = [(PILL.x + PILL.w / 2 - C473.S[0]) / C473.k + C473.P[0], (PILL.y + PILL.h / 2 - C473.S[1]) / C473.k + C473.P[1]];
  // H3 (spec §10.18): on f482 the dive's thumbnail lands on the full frame at exactly 1:1, but Chromium paints dash4 at
  // the composed scale 0.05 × 20 with up to 28 levels of difference on its round shapes (the search ring, the send
  // button). So the last frame swaps in a full-size dash4 at (0, 0), untransformed, as b4 draws it on f483.
  landing = box(root, "b3-landing", 0, 0, 1920, 1080);
  dash4(landing).reset();
}

/** slap() as a scale for put(), exactly 1 once its ring has died out (so a settled element carries no transform). */
const settled = (s) => (s == null || Math.abs(s - 1) < 1e-7 ? 1 : s);

export function render(t) {
  const f = frame(t);
  // the last frame: the dashboard itself, full frame at 1:1 (the dive's exact landing; nothing else is visible)
  show(landing, f >= 482);
  show(cam, f < 482);
  setStyle(fld, "background", f < 280 ? C.ink : VIOLET);

  // ---- the camera, with the landing jolts on y ----
  const c = camAt(f);
  const jy = f >= 474 ? 0 : jolt(t, 285 / 30, 9) + jolt(t, 323 / 30, 9) + jolt(t, 371 / 30, 9) + jolt(t, 400 / 30, 7);
  cam2(cam, c.k, c.P, [c.S[0], c.S[1] + jy]);

  // ---- the turn (f277–f283 in 3D; flat from f284, when it is done) ----
  const turning = f < 284;
  const a = 180 * inOut(clamp((f - 276) / 8));
  setStyle(persp, "perspective", turning ? `${(1800 / c.k).toFixed(3)}px` : "none");
  setStyle(flipper, "transform-style", turning ? "preserve-3d" : "flat");
  setStyle(flipper, "transform", turning ? `rotateY(${a.toFixed(4)}deg)` : "none");
  for (const face of [front, inv.el]) setStyle(face, "backface-visibility", turning ? "hidden" : "visible");
  setStyle(inv.el, "transform", turning ? "rotateY(180deg)" : "none");
  setStyle(front, "visibility", f < 281 ? "visible" : "hidden");
  setStyle(inv.el, "visibility", f >= 281 ? "visible" : "hidden");
  setStyle(chat.caret, "visibility", f < 281 && caretOn(f) ? "visible" : "hidden"); // an explicit visible would show through the hidden face

  // ---- the invoice: rows print as their stamps land, the thumbnails pop with them ----
  inv.rows.forEach((r, i) => {
    printReveal(r.ink, t, LANDS[i], 5);
    put(r.th, { s: settled(slap(t, LANDS[i], 1.15, 2)) });
  });
  printReveal(inv.due, t, 373, 5);
  printReveal(inv.total, t, 373, 5);
  // "per": the 25 seats light one by one (f383–f396) and the orange underline draws under "$49.00 per seat"
  inv.seats.forEach((e, i) => setStyle(e, "background", f >= 383 + Math.floor((14 * i) / 25) ? C.orange : "rgb(10 10 10 / 0.18)"));
  setStyle(inv.uline, "background-size", `${(outCubic(fprog(t, 383, 388)) * 100).toFixed(2)}% 3px`);
  // the beat f414: the renewal rolls a month, Feb 1 up and out, Mar 1 in from below (0.8em of 18 px)
  const odo = outCubic(fprog(t, 414, 417));
  put(inv.odo[0], { o: odo < 1 ? 1 : 0, y: -14.4 * odo });
  put(inv.odo[1], { o: f >= 414 ? 1 : 0, y: 14.4 * (1 - odo) });
  // "something": the highlighter marks row 01's "Rented from a provider" (f441–f452)
  setStyle(inv.hl, "background-size", `${(clamp((f - 441) / 11) * 100).toFixed(2)}% 100%`);
  // the dive: row 02's thumbnail loses its radius and rim (f478–f482), so f482 is the bare dashboard
  const dz = fprog(t, 478, 482);
  setStyle(inv.rows[1].th, "border-radius", dz >= 1 ? "0" : `${(6 * (1 - dz)).toFixed(3)}px`);
  setStyle(inv.rims[1], "visibility", dz >= 1 ? "hidden" : "visible");
  setStyle(inv.rims[1], "border-radius", `${(6 * (1 - dz)).toFixed(3)}px`);
  setStyle(inv.rims[1], "box-shadow", `inset 0 0 0 ${(1.5 * (1 - dz)).toFixed(3)}px rgb(10 10 10 / 0.16)`);

  // ---- the stamps and the seal, in the invoice's plane ----
  for (const s of stampEls) {
    const sc = slap(t, s.at, s.s0, s.n);
    put(s.el, { o: sc == null ? 0 : 1, x: s.cx - s.w / 2, y: s.cy - s.h / 2, rz: s.rot, s: settled(sc) });
  }
  const ss = slap(t, 397, 1.5, 3);
  put(seal, { o: ss == null ? 0 : 1, x: SEAL.cx - SEAL.d / 2, y: SEAL.cy - SEAL.d / 2, rz: -12, s: settled(ss) });

  // ---- S8: the footage panel slides in on the beat (f431–f440) and plays frame for frame ----
  const pin = outCubic(clamp((f - 431) / 9));
  put(panel.el, { o: f >= 431 ? 1 : 0, x: 680 * (1 - pin) });
  if (f >= 431) panel.frame(t);

  // ---- the message pill: slapped across the seam on "For" (f441), typed from f443, sent on "used" (f461); from f474
  // it rides the camera into the dive and is gone from f479 ----
  const sp = slap(t, 441, 1.06, 2);
  const on = sp != null && f < 479;
  if (!on) put(pill.el, { o: 0 });
  else {
    const n = typedWords(f, 443, PILL_WORDS.length);
    if (pill.n !== n) {
      pill.txt.textContent = PILL_WORDS.slice(0, n).join(" ");
      pill.n = n;
    }
    setStyle(pill.caret, "visibility", caretOn(f) ? "visible" : "hidden");
    put(pill.send, { s: f < 461 ? 1 : 0.8 + 0.2 * outCubic(fprog(t, 461, 464)) });
    if (f < 474) put(pill.el, { s: settled(sp) });
    else {
      const cx = c.S[0] + c.k * (pillLocal[0] - c.P[0]), cy = c.S[1] + c.k * (pillLocal[1] - c.P[1]);
      put(pill.el, { x: cx - (PILL.x + PILL.w / 2), y: cy - (PILL.y + PILL.h / 2), s: (c.k / C473.k) * settled(sp) });
    }
  }
}
