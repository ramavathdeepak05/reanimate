// 9 – 17 s. Three words stamp down beside an invoice that fills in as they land.
import { ease, el, lerp, prog, put } from "../lib.js";
import { box, line, said, saidAll, say } from "./kit.js";

export const name = "invoice";
export const from = 9;
export const to = 17;

const STAMPS = [
  { text: "Rent it.", at: said(3, 1), y: 150 },
  { text: "Rebrand it.", at: said(3, 6), y: 318 },
  { text: "Bill you.", at: said(3, 10), y: 486 },
];
const ROWS = [
  { label: "AI model", note: "rented from someone else", amount: "", at: said(3, 1) + 0.15 },
  { label: "Dashboard", note: "built on top", amount: "", at: said(3, 6) + 0.15 },
  { label: "25 seats", note: "$49 per seat, per month", amount: "$1,225", at: said(3, 10) + 0.15 },
];

let stamps, sheet, rows, total, seal, tail;

export function init(root) {
  sheet = box(root, "k-invoice", 1130, 150, 600, 780, `<header><b>INVOICE</b><span>No. 0042 · monthly</span></header>`);
  rows = ROWS.map((r) => el("div", "k-invoice-row", sheet, `<div><b>${r.label}</b><span>${r.note}</span></div><em>${r.amount}</em>`));
  total = el("div", "k-invoice-total", sheet, `<span>Due every month</span><b>$1,225</b>`);
  seal = el("div", "k-seal", sheet, "PER SEAT");
  stamps = STAMPS.map((s, i) => box(root, `k-stamp${i === 2 ? " k-stamp--alert" : ""}`, 134, s.y, null, null, s.text));
  tail = line(root, "k-small k-on-paper", "For something you could have used yourself.", 140, 760);
}

export function render(t) {
  const a = ease.expo(prog(t, from, from + 0.7));
  put(sheet, { o: a, y: (1 - a) * 60, rz: lerp(1, -3, a), blur: (1 - a) * 10 });
  rows.forEach((r, i) => {
    const b = ease.expo(prog(t, ROWS[i].at, ROWS[i].at + 0.45));
    put(r, { o: b, x: (1 - b) * 24 });
  });
  const tt = said(3, 12);
  const b = ease.expo(prog(t, tt, tt + 0.45));
  put(total, { o: b, y: (1 - b) * 16 });
  // the seal comes down hard on "seat"
  const st = said(3, 13) - 0.05;
  const hit = ease.outQuint(prog(t, st, st + 0.28));
  put(seal, { o: prog(t, st, st + 0.06), s: lerp(2.2, 1, hit), rz: -14 });

  stamps.forEach((s, i) => {
    const at = STAMPS[i].at - 0.07;
    const h = ease.outQuint(prog(t, at, at + 0.3));
    put(s, { o: prog(t, at, at + 0.07), s: lerp(1.35, 1, h), y: (1 - h) * -18 });
  });
  say(tail.words, t, saidAll(3, 14, 20));
}
