// 53 – 60 s. One client's numbers, one at a time: 5 → 14 batches a person, then 90% fewer errors.
import { ease, el, lerp, prog, put } from "../lib.js";
import { box, leave, line, said, saidAll, say } from "./kit.js";

export const name = "proof";
export const from = 53;
export const to = 60;

const NEXT = said(8, 10) - 0.25;
let lead, g1, five, arrow, fourteen, unit, g2, ninety, fewer, foot;

export function init(root) {
  lead = line(root, "k-small k-on-paper", "That's one client's team:", 140, 132);
  g1 = box(root, "", 0, 0, 1920, 1080);
  const row = box(g1, "k-nums", 126, 196);
  five = el("b", "", row, "5");
  arrow = el("i", "", row, "→");
  fourteen = el("b", "k-green", row, "14");
  unit = line(g1, "k-head k-on-paper", "batches per person", 140, 730);
  g2 = box(root, "", 0, 0, 1920, 1080);
  ninety = box(g2, "k-nums", 126, 196, null, null, `<b class="k-green">90%</b>`).firstChild;
  fewer = line(g2, "k-head k-on-paper", "fewer errors.", 140, 730);
  foot = box(root, "k-label k-label--ink", 140, 968, null, null, "One client's results.");
}

const set = (e, v) => e._t !== v && (e.textContent = e._t = v);

export function render(t) {
  say(lead.words, t, saidAll(8, 0, 3));
  const a = ease.expo(prog(t, said(8, 4) - 0.07, said(8, 4) + 0.45));
  put(five, { o: a, y: (1 - a) * 80, blur: (1 - a) * 12 });
  const b = ease.expo(prog(t, said(8, 8) - 0.07, said(8, 8) + 0.4));
  put(arrow, { o: b, x: (1 - b) * -70 });
  const at = said(8, 9) - 0.07;
  const c = ease.expo(prog(t, at, at + 0.45));
  put(fourteen, { o: c, y: (1 - c) * 80, blur: (1 - c) * 12 });
  set(fourteen, String(Math.round(lerp(5, 14, ease.outCubic(prog(t, at, at + 0.6))))));
  say(unit.words, t, saidAll(8, 5, 7), { dy: 40 });
  leave(g1, t, NEXT);

  const n = said(8, 11) - 0.07;
  const d = ease.expo(prog(t, n, n + 0.45));
  put(ninety, { o: d, y: (1 - d) * 80, blur: (1 - d) * 12 });
  set(ninety, `${Math.round(90 * ease.outCubic(prog(t, n, n + 0.7)))}%`);
  say(fewer.words, t, saidAll(8, 12, 13), { dy: 40 });
  put(foot, { o: prog(t, from + 0.4, from + 0.9) * 0.75 });
}
