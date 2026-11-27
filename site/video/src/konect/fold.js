// 25.5 – 33 s. A monitor crowded with windows. One by one they fold up and drop into a phone, which ends
// on a single chat thread.
import { ease, el, lerp, prog, put } from "../lib.js";
import { CHECK, box, bubble, line, phone, said, saidAll, say } from "./kit.js";

export const name = "fold";
export const from = 25.5;
export const to = 33;

export const PHONE_AT = { x: 1380, y: 150 };
const WINDOWS = [
  { name: "CRM", x: 160, y: 292, w: 520, h: 330, kind: "table" },
  { name: "Admin panel", x: 566, y: 330, w: 480, h: 300, kind: "toggles" },
  { name: "Spreadsheet", x: 214, y: 476, w: 500, h: 316, kind: "grid" },
  { name: "Email", x: 624, y: 520, w: 430, h: 282, kind: "list" },
];
const DROP = WINDOWS.map((_, k) => said(5, 4) + k * 0.6); // each window leaves on its own beat
const GONE = said(5, 10) - 0.3; // the monitor goes
const SETTLE = GONE + 0.75; // the chips fold into the header
const HANDOVER = 32.6; // the next scene's phone takes over, in the same place

let head, small, monitor, wins, ph, chips, hello, all, arrow, one;

const BODY = {
  table: `<div class="k-rows">${"<i></i>".repeat(6)}</div>`,
  toggles: `<div class="k-toggles">${"<i><b></b></i>".repeat(5)}</div>`,
  grid: `<div class="k-cells"></div>`,
  list: `<div class="k-mails">${"<i><b></b></i>".repeat(4)}</div>`,
};

export function init(root) {
  head = line(root, "k-head k-on-paper", "Konect has no dashboard.", 136, 72);
  small = line(root, "k-small k-on-paper", "Same AI, and we say so.", 140, 178);
  monitor = box(root, "k-monitor", 120, 250, 980, 590, `<div></div><span></span>`);
  wins = WINDOWS.map((w) => box(root, "k-win", w.x, w.y, w.w, w.h, `<header><i></i><i></i><i></i><b>${w.name}</b></header>${BODY[w.kind]}`));
  ph = phone(root);
  chips = WINDOWS.map((w, k) => {
    const c = bubble(ph.thread, "chip", 14 + k * 58, `<em>${CHECK}</em><b>${w.name}</b><span>connected</span>`);
    return c;
  });
  hello = bubble(ph.thread, "l", 14, "What do you need?");
  all = line(root, "k-big k-on-paper", "All of this", 134, 372);
  arrow = line(root, "k-big k-green", "→", 134, 520);
  one = line(root, "k-big k-on-paper", "one chat.", 134 + 190, 520);
}

export function render(t) {
  say(head.words, t, saidAll(5, 0, 3), { dy: 40 });
  say(small.words, t, saidAll(5, 4, 9));

  const m = ease.expo(prog(t, from, from + 0.6));
  const g = ease.inOutCubic(prog(t, GONE, GONE + 0.55));
  put(monitor, { o: m * (1 - g), y: (1 - m) * 40, x: -g * 160, blur: Math.max(1 - m, g) * 10 });

  let landed = 0;
  wins.forEach((w, k) => {
    const src = WINDOWS[k];
    const a = ease.outBack(prog(t, from + 0.12 + k * 0.1, from + 0.6 + k * 0.1));
    const p = ease.inOutCubic(prog(t, DROP[k], DROP[k] + 0.8));
    // from where it sits on the monitor to its place in the thread, over an arc, folding flat as it goes
    const tx = PHONE_AT.x + 190 - (src.x + src.w / 2);
    const ty = PHONE_AT.y + 150 + k * 58 - (src.y + src.h / 2);
    put(w, {
      o: prog(t, from + 0.12 + k * 0.1, from + 0.3 + k * 0.1) * (1 - prog(p, 0.82, 1)),
      x: tx * p,
      y: ty * p - Math.sin(Math.PI * p) * 150 + (1 - a) * 30,
      s: lerp(0.9, 1, a) * lerp(1, 0.2, p),
      sy: lerp(1, 0.35, Math.sin(Math.PI * Math.min(1, p * 1.15))),
      rz: Math.sin(Math.PI * p) * (k % 2 ? -9 : 9),
    });
    const c = ease.outBack(prog(t, DROP[k] + 0.66, DROP[k] + 1.0));
    const away = ease.inOutCubic(prog(t, SETTLE + k * 0.05, SETTLE + 0.3 + k * 0.05));
    put(chips[k], { o: prog(t, DROP[k] + 0.66, DROP[k] + 0.8) * (1 - away), s: lerp(0.8, 1, c), y: -away * (20 + k * 58) });
    if (t >= DROP[k] + 0.7) landed++;
  });

  const a = ease.expo(prog(t, from + 0.2, from + 0.9));
  put(ph.root, { o: t < HANDOVER ? a : 0, x: PHONE_AT.x, y: PHONE_AT.y + (1 - a) * 50, blur: (1 - a) * 10 });
  const sub = landed ? `${landed} system${landed > 1 ? "s" : ""} connected` : "Connecting…";
  if (ph.sub._t !== sub) ph.sub.textContent = ph.sub._t = sub;
  const h = ease.expo(prog(t, SETTLE + 0.4, SETTLE + 0.9));
  put(hello, { o: h, y: (1 - h) * 16 });

  say(all.words, t, [said(5, 10), said(5, 10) + 0.12, said(5, 10) + 0.24], { dy: 60 });
  say(arrow.words, t, [said(5, 14)], { dy: 0 });
  put(arrow.el, { x: (1 - ease.expo(prog(t, said(5, 14), said(5, 14) + 0.5))) * -60 });
  say(one.words, t, [said(5, 14) + 0.25, said(5, 14) + 0.4], { dy: 60 });
}
