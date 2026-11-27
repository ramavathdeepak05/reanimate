// 0 – 9 s. A slick made-up AI product; a pointer takes its corner and peels it off like a sticker. A plain
// chat box is underneath. Four more products do the same.
import { ease, el, lerp, prog, put, setStyle } from "../lib.js";
import { box, leave, line, pointer, said, saidAll, say } from "./kit.js";

export const name = "hook";
export const from = 0;
export const to = 9;

const BW = 560, BH = 640; // a product card at scale 1
const DIAG = Math.hypot(BW, BH);
const U = [-BW / DIAG, BH / DIAG]; // the way the sticker is pulled: from the top right corner to the bottom left
const MAIN = { x: 1220, y: 220, s: 1 };
const SLOT_S = 300 / BW;
const slot = (k) => ({ x: 138 + k * 336, y: 600, s: SLOT_S });

const PRODUCTS = [
  { title: "Sales AI", tag: "Close more, instantly", a: "#7c5cff", b: "#ff6ac1", shape: "50%" },
  { title: "Support AI", tag: "Answers on autopilot", a: "#ff8a3d", b: "#ffcf5c", shape: "30%" },
  { title: "HR AI", tag: "People ops, reimagined", a: "#1fa2ff", b: "#7bf0e0", shape: "50% 50% 12% 50%" },
  { title: "Finance AI", tag: "Books that close themselves", a: "#f0426f", b: "#ff9a6b", shape: "22%" },
  { title: "Ops AI", tag: "Workflows that think", a: "#5b6cff", b: "#9be15d", shape: "50% 12% 50% 12%" },
];

let g1, small1, big1a, big1b, g2, small2, same, logo, cards, cursor;

// The part of a polygon on one side of the fold: points p with (p - m)·U >= 0 when keep is 1, < 0 when -1.
function cut(poly, m, keep) {
  const side = (p) => ((p[0] - m[0]) * U[0] + (p[1] - m[1]) * U[1]) * keep;
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) {
      const k = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
  });
  return out;
}
const RECT = [[0, 0], [BW, 0], [BW, BH], [0, BH]];
const path = (poly, dx = 0, dy = 0) => (poly.length ? `polygon(${poly.map((p) => `${(p[0] + dx).toFixed(1)}px ${(p[1] + dy).toFixed(1)}px`).join(",")})` : "polygon(0 0)");

function product(root, p) {
  const card = box(root, "k-prod", 0, 0, BW, BH);
  // what is underneath: a plain chat box, the same under every one
  el("div", "k-plain", card, `<header><i></i><i></i><i></i><span>AI model</span></header>
    <div class="k-plain-row k-plain-row--r" style="width:46%"></div>
    <div class="k-plain-row" style="width:72%"></div><div class="k-plain-row" style="width:58%"></div>
    <div class="k-plain-row k-plain-row--r" style="width:34%"></div>
    <div class="k-plain-row" style="width:66%"></div>
    <footer>Message…</footer>`);
  const front = el("div", "k-face", card, `<div class="k-face-logo" style="border-radius:${p.shape}"></div>
    <div class="k-face-badge">✦ AI-powered</div>
    <h3>${p.title}</h3><p>${p.tag}</p>
    <div class="k-face-stats"><i></i><i></i><i></i></div>
    <div class="k-face-cta">Upgrade · per seat</div>`);
  front.style.background = `linear-gradient(140deg, ${p.a}, ${p.b})`;
  // the back of the sticker, folded over; its box is larger than the card so the fold can leave it
  const lift = el("div", "k-flap-shadow", card);
  const flap = el("div", "k-flap", lift);
  return { card, front, flap, lift };
}

// p: how far the corner has been pulled, 0 (flat) to 1 (the fold has reached the far corner)
function peel(c, p) {
  if (p <= 0) {
    setStyle(c.front, "clip-path", "none");
    setStyle(c.lift, "display", "none");
    return;
  }
  const m = [BW + U[0] * DIAG * p, U[1] * DIAG * p]; // a point on the fold
  setStyle(c.front, "clip-path", path(cut(RECT, m, 1)));
  const off = cut(RECT, m, -1).map((q) => {
    const d = (q[0] - m[0]) * U[0] + (q[1] - m[1]) * U[1];
    return [q[0] - 2 * d * U[0], q[1] - 2 * d * U[1]];
  });
  setStyle(c.lift, "display", "");
  setStyle(c.lift, "opacity", (1 - prog(p, 0.72, 1.02)).toFixed(3));
  setStyle(c.flap, "clip-path", path(off, BW * 2, BH * 2));
}

export function init(root) {
  g1 = box(root, "", 0, 0, 1920, 1080);
  small1 = line(g1, "k-small k-on-dark", "That AI tool you pay for every month?", 140, 318);
  big1a = line(g1, "k-big k-on-dark", "Check what's", 134, 396);
  big1b = line(g1, "k-big k-on-dark", "inside.", 134, 540);

  g2 = box(root, "", 0, 0, 1920, 1080);
  same = line(g2, "k-big k-on-dark", "Same AI.", 134, 150);
  logo = line(g2, "k-big k-on-dark", "New logo.", 134 + 640, 150);
  small2 = line(g2, "k-small k-on-dark", "It's one of the same three AI models. With a new logo on it.", 140, 356);

  cards = PRODUCTS.map((p) => product(root, p));
  cursor = pointer(root);
}

export function render(t) {
  // line 1
  say(small1.words, t, saidAll(1, 0, 7));
  say(big1a.words, t, saidAll(1, 8, 9), { dy: 60 });
  say(big1b.words, t, saidAll(1, 10, 10), { dy: 60 });
  leave(g1, t, 3.95);

  // line 2
  say(small2.words, t, saidAll(2, 0, 13));
  say(same.words, t, [said(2, 4), said(2, 6)], { dy: 60 });
  say(logo.words, t, [said(2, 10), said(2, 11)], { dy: 60 });
  put(logo.el, { x: same.el.offsetWidth - 640 + 44 });

  // the first product: arrives, has its corner lifted, is peeled, then joins the row
  const main = cards[0];
  const a = ease.expo(prog(t, 0.15, 0.95));
  const move = ease.inOutCubic(prog(t, 5.7, 6.45));
  const to = slot(0);
  const pos = { x: lerp(MAIN.x, to.x, move), y: lerp(MAIN.y, to.y, move), s: lerp(MAIN.s, to.s, move) };
  put(main.card, { o: a, x: pos.x, y: pos.y + (1 - a) * 40, s: pos.s * lerp(0.94, 1, a), blur: (1 - a) * 12 });
  const p0 = 0.1 * ease.inOutCubic(prog(t, 3.05, 3.9)) + 1.02 * ease.inOutCubic(prog(t, 4.2, 5.45));
  peel(main, p0);

  // the pointer comes for the corner and pulls it
  const reach = ease.inOutCubic(prog(t, 1.9, 3.0));
  const corner = [MAIN.x + BW - 8, MAIN.y + 6];
  const pulled = [corner[0] + U[0] * DIAG * 2 * p0, corner[1] + U[1] * DIAG * 2 * p0];
  const cx = lerp(1700, pulled[0], reach), cy = lerp(1130, pulled[1], reach);
  put(cursor, { o: prog(t, 1.9, 2.1) * (1 - prog(t, 5.2, 5.45)), x: cx - 6, y: cy - 4 });

  // four more
  for (let k = 1; k < cards.length; k++) {
    const c = cards[k], s = slot(k);
    const b = ease.expo(prog(t, 5.9 + k * 0.09, 6.5 + k * 0.09));
    put(c.card, { o: b, x: s.x, y: s.y + (1 - b) * 46, s: s.s * lerp(0.9, 1, b), blur: (1 - b) * 10 });
    peel(c, 1.02 * ease.inOutCubic(prog(t, 6.7 + (k - 1) * 0.24, 7.5 + (k - 1) * 0.24)));
  }
}
