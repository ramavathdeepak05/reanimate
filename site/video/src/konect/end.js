// 60 – 65 s. "Stop paying for wrappers." Then the dark opens from the middle on the logo and the address.
import { ease, lerp, prog, put, setStyle } from "../lib.js";
import { box, line, said, saidAll, say } from "./kit.js";

export const name = "end";
export const from = 60;
export const to = 66;

const OPEN = said(9, 4) - 0.45;
let stop1, stop2, dark, lock, by, url;

export function init(root) {
  stop1 = line(root, "k-huge k-on-green", "Stop paying", 130, 280);
  stop2 = line(root, "k-huge k-on-green", "for wrappers.", 130, 470);
  dark = box(root, "k-end", 0, 0, 1920, 1080);
  lock = box(dark, "k-lockup", 0, 372, 1920, null, `<img src="assets/konect/icon.png" width="150" height="150" alt=""><b>Konect</b>`);
  by = box(dark, "k-by", 0, 566, 1920, null, "by QUAICU");
  url = box(dark, "k-url", 0, 700, 1920, null, "quaicu.org/mcp-servers");
}

export function render(t) {
  say(stop1.words, t, saidAll(9, 0, 1), { dy: 70 });
  say(stop2.words, t, saidAll(9, 2, 3), { dy: 70 });
  const w = ease.inOutCubic(prog(t, OPEN, OPEN + 0.7));
  setStyle(dark, "clip-path", w < 1 ? `circle(${(w * 1200).toFixed(0)}px at 960px 540px)` : "none");
  setStyle(dark, "visibility", w > 0 ? "" : "hidden");
  const a = ease.expo(prog(t, said(9, 4) - 0.07, said(9, 4) + 0.6));
  put(lock, { o: a, y: (1 - a) * 30, s: lerp(0.94, 1, a), blur: (1 - a) * 12 });
  const b = ease.expo(prog(t, said(9, 5) - 0.07, said(9, 5) + 0.5));
  put(by, { o: b, y: (1 - b) * 16 });
  const c = ease.expo(prog(t, said(9, 6) + 0.35, said(9, 6) + 0.9));
  put(url, { o: c, y: (1 - c) * 16 });
}
