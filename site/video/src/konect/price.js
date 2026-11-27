// 44.5 – 53 s. A pile of AI subscriptions collapses into one line; then ×3 grows beside a team of three.
import { ease, el, hash, lerp, prog, put } from "../lib.js";
import { box, leave, line, said, saidAll, say } from "./kit.js";

export const name = "price";
export const from = 44.5;
export const to = 53;

const SUBS = [
  ["AI assistant", "per seat", "#7c5cff"], ["Chatbot add-on", "per seat", "#ff8a3d"], ["Automation credits", "per month", "#1fa2ff"],
  ["Meeting notes AI", "per seat", "#f0426f"], ["AI analytics", "per seat", "#5b6cff"], ["Writing AI", "per seat", "#16b8a6"], ["Support bot", "per month", "#e0a422"],
];
const COLLAPSE = said(7, 0) + 0.1;
const NEXT = said(7, 13) - 0.2; // "and nearly three times"

let g1, pile, one, inc, not, strike, g2, people, times, cap, tail;

export function init(root) {
  g1 = box(root, "", 0, 0, 1920, 1080);
  pile = SUBS.map(([n, per, c], k) => box(g1, "k-sub", 960 - 170 + (hash(k * 7 + 1) - 0.5) * 620, 500 - 90 + (hash(k * 7 + 2) - 0.5) * 380, 340, 180, `<i style="background:${c}"></i><b>${n}</b><span>${per}</span><em>$$$</em>`));
  one = line(g1, "k-big k-on-dark", "One price.", 0, 400);
  inc = line(g1, "k-big k-green-l", "AI included.", 0, 400);
  const w1 = one.el.offsetWidth, w2 = inc.el.offsetWidth, x0 = (1920 - w1 - w2 - 44) / 2;
  one.el.style.left = `${x0}px`;
  inc.el.style.left = `${x0 + w1 + 44}px`;
  not = line(g1, "k-small k-on-dark", "Not a stack of subscriptions.", 0, 610);
  not.el.style.left = `${(1920 - not.el.offsetWidth) / 2}px`;
  strike = el("i", "k-strike", not.el);

  g2 = box(root, "", 0, 0, 1920, 1080);
  people = [0, 1, 2].map((k) => box(g2, "k-person", 300 + k * 176, 372, 140, 290, `<i></i><b></b>`));
  times = box(g2, "k-times", 890, 232, null, null, "×3");
  cap = line(g2, "k-head k-on-dark", "Nearly 3× the output", 300, 736);
  tail = line(g2, "k-small k-on-dark", "from the team you already have.", 302, 848);
}

export function render(t) {
  pile.forEach((p, k) => {
    const a = ease.outBack(prog(t, from + k * 0.035, from + 0.4 + k * 0.035));
    const c = ease.inOutCubic(prog(t, COLLAPSE + k * 0.03, COLLAPSE + 0.6 + k * 0.03));
    const dx = 960 - 170 - p.offsetLeft, dy = 470 - 90 - p.offsetTop;
    put(p, { o: prog(t, from + k * 0.035, from + 0.15 + k * 0.035) * (1 - prog(c, 0.7, 1)), x: dx * c, y: dy * c, s: lerp(0.7, 1, a) * lerp(1, 0.25, c), sy: lerp(1, 0.2, c), rz: (hash(k * 7 + 3) - 0.5) * 26 * (1 - c) });
  });
  say(one.words, t, [COLLAPSE + 0.3, COLLAPSE + 0.42], { dy: 60 });
  say(inc.words, t, saidAll(7, 6, 7), { dy: 60 });
  say(not.words, t, saidAll(7, 8, 12));
  const s = ease.inOutCubic(prog(t, said(7, 12) + 0.35, said(7, 12) + 0.7));
  put(strike, { o: s > 0 ? 1 : 0, sx: s });
  leave(g1, t, NEXT);

  people.forEach((p, k) => {
    const a = ease.outBack(prog(t, NEXT + 0.2 + k * 0.08, NEXT + 0.65 + k * 0.08));
    put(p, { o: prog(t, NEXT + 0.2 + k * 0.08, NEXT + 0.35 + k * 0.08), y: (1 - a) * 50, s: lerp(0.8, 1, a) });
  });
  const x = said(7, 15) - 0.07;
  const grow = ease.outBack(prog(t, x, x + 0.6));
  put(times, { o: prog(t, x, x + 0.1), s: lerp(0.2, 1, grow) * lerp(1, 1.04, prog(t, x + 0.6, to)) });
  say(cap.words, t, [said(7, 14), said(7, 15), said(7, 17), said(7, 18)], { dy: 40 });
  say(tail.words, t, saidAll(7, 19, 24));
}
