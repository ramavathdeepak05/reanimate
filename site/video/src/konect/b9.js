// 59.50 – 65 s (f1785–f1949). "Stop paying for wrappers. Konect, by QUAICU."
// (spec-r4.md §8.8: design-b9 binding, with the exit of D8, B8OUT built from B8_END, and the frozen peel and yank)
// H  f1785–1808  Beat 8's full stop has grown into the film's one orange field; its result line and label hold on it,
//                creeping, to f1796, then split apart: the line drops out of the bottom, the label rises out of the top.
// L  f1809–1853  "Stop paying for wrappers." settles word by word in ink. On "wrappers." a window opens inside the
//                sentence and pushes the words apart; the wrapper products' own pictures flash in it, three frames each,
//                and Sales AI holds; an ink pill across the window's bottom edge names and prices each one.
// P  f1854–1864  On the downbeat the sheet's bottom-right corner pops up as a stiff, flat dog-ear: green underneath.
// Y  f1865–1870  On "Konect" the whole orange sheet, line, window and all, is yanked off to the top left.
// E  f1868–1949  The end card was under it all along: ink, the Konect lockup springing up, the green band, BY QUAICU
//                on the seam (f1879), the address (f1884), the outline arrow (f1897–f1903); a 3% creep to the end.
import { el, put, setSrc, setStyle } from "../lib.js";
import { C, baseTop, box, clipWindow, field, fprog, frame, inCubic, lockup, mark, outCubic, outQuad, outQuint, outlineArrow, peeler2, settle, slap, snapEase, yank } from "./kit.js";
import { resultLine } from "./b8.js";
import { B8_END, H8 } from "./shots.js";
import { PRODUCTS, WRAPPERS, hiLabel } from "./ui.js";

export const name = "b9";
export const from = H8;
export const to = 65;

const px = (v) => `${v.toFixed(2)}px`;
// ?b9nocreep: B8OUT without its creep, for the H8 pixel-identity check against b8's f1784 (spec §9)
const NOCREEP = new URLSearchParams(location.search).has("b9nocreep");

// the line (§4.3): 104 px, baseline 560; the closed line (1229.8 px) centred on 960; each word's box left in it, from
// the measured advances (Stop 228.9, paying 326.2, for 137.4, wrappers. 466.5; space 23.6); −1: left of the window
const L0 = 960 - 1229.8 / 2, SPACE = 23.6, FOR_W = 137.4;
const WORDS = [["Stop", 0, 1809, -1], ["paying", 252.5, 1819, -1], ["for", 602.3, 1829, -1], ["wrappers.", 763.3, 1834, 1]];
// the window (§4.4): y 390–678, opening 12 → 384 px wide on "wrappers."; the flash, three frames a product, then Sales AI
const WIN_H = 288, WIN_CY = 534;
const FLASH = [["support", 1834], ["hr", 1837], ["finance", 1840], ["ops", 1843], ["sales", 1846]];
const PRICE = Object.fromEntries(WRAPPERS.map((w) => [w.name, w.price]));
// the lift (§4.6): the corner C0 pulled along n (b4's); its grip on f1865, the yank's pivot
const C0 = [1920, 1080], N = [-0.829, -0.559];
const G1865 = [C0[0] + 354 * N[0], C0[1] + 354 * N[1]];
// the end card's lockup (§4.8): the icon at 186 px (its raster is 192), "Konect" at 250 px, 48 apart, 1028.3 wide,
// centred on x 960 with its middle at y 354
const IC = 186, WM = 250, LX = 960 - (IC + 48 + 3.177 * WM) / 2, LY = 354 - IC / 2;
const ICON = "assets/konect/icon.png";

/** The product pill (b9-local, §4.5): an ink pill with the product's mark, name and per-seat price in orange. Each
 *  copy's width is measured once at init (untransformed, unrounded), so set(key) can keep it centred on the window.
 *  It bridges a seam (spec D16). */
function productPill(parent) {
  const e = box(parent, "b9-pill", 0, 650);
  e.dataset.bridge = "";
  const html = (key) => `${mark(key, 26, PRODUCTS[key].hue)}<span>${PRODUCTS[key].name}</span><em>${PRICE[PRODUCTS[key].name]} / seat</em>`;
  const widths = {};
  for (const [key] of FLASH) {
    e.innerHTML = html(key);
    widths[key] = e.getBoundingClientRect().width;
  }
  const o = { el: e, key: null, w: 0 };
  o.set = (key) => {
    if (o.key === key) return;
    e.innerHTML = html(key);
    o.key = key;
    o.w = widths[key];
  };
  return o;
}

let endEl, lock, by, url, arrow, sheetShadow, sheet, line, words, win, pill, peel, outLine, outLab;

export function init(root) {
  // ---- END: the end card, under everything from the first frame ----
  endEl = box(root, "b9-box", 0, 0, 1920, 1080);
  endEl.style.transformOrigin = "960px 540px";
  field(endEl, C.ink);
  box(endEl, "b9-box", -40, 744, 2000, 376).style.background = C.green; // drawn wide so the creep never shows an edge
  lock = box(endEl, "b9-box", 0, 0, 1920, 1080);
  lock.style.transformOrigin = `960px ${LY + IC / 2}px`;
  const icon = el("img", "b9-icon", lock);
  icon.alt = "";
  icon.draggable = false;
  icon.width = icon.height = IC;
  Object.assign(icon.style, { left: `${LX}px`, top: `${LY}px` });
  setSrc(icon, ICON);
  box(lock, "b9-wm", LX + IC + 48, baseTop(WM, LY + IC / 2 + (0.703 * WM) / 2), null, null, "Konect"); // caps' middle on the icon's
  by = box(endEl, "b9-by", 0, 708, null, null, "<i></i><span>by QUAICU</span>");
  by.dataset.bridge = "";
  by.style.left = `${960 - by.getBoundingClientRect().width / 2}px`; // measured untransformed (init runs before any transform)
  url = lockup(endEl, "quaicu.org/mcp-servers", { size: 104, color: C.paper, x: 290.75, y: baseTop(104, 948) });
  arrow = outlineArrow(endEl, 1629.25, 922, { color: C.paper, stroke: 3, dir: 1, tail: 1469.25 });

  // ---- the orange sheet (the last wrapper): its shadow for the yank, the face with the line, window and pill, the peel ----
  sheetShadow = box(root, "b9-box", 0, 0, 1920, 1080);
  sheet = box(root, "b9-box", 0, 0, 1920, 1080);
  const face = box(sheet, "b9-face", 0, 0, 1920, 1080);
  line = box(face, "b9-box", 0, 0, 1920, 1080);
  line.style.transformOrigin = `960px ${WIN_CY}px`;
  words = WORDS.map(([w]) => lockup(line, w, { size: 104, color: C.ink, x: 0, y: baseTop(104, 560) }));
  win = clipWindow(line, { fill: "#111" });
  pill = productPill(line);
  peel = peeler2(face, 1920, 1080, {
    stiff: 0.9, back: C.paper, backStops: [["#d9d5cc", 0], ["#e6e3dc", 2], ["#f2f0eb", "55%"], ["#fafaf7", "100%"]],
    edgeW: 0, light: [0.6, 0.8], alpha: 0.3, castO: (d) => 10 + 0.04 * d, castB: [14, 14], foot: [24, 0.18], margin: 0.5,
  });

  // ---- B8OUT: beat 8's result line and label on b8's last pixels (B8_END), on top ----
  outLine = resultLine(root);
  outLab = hiLabel(root, B8_END.label.text, { x: B8_END.label.x, y: B8_END.label.y, tab: B8_END.label.tab });
  outLab.set(1);
  for (const e of [outLine.el, outLab.el]) e.style.transformOrigin = "960px 540px";
}

export function render(t) {
  const f = frame(t);

  // ---- B8OUT: held (with b8's creep resumed) through f1796, then split apart f1797–f1808; gone from f1809 ----
  const outOn = f < 1809 - 1e-6;
  const cr = NOCREEP ? 1 : 1 + 0.00046 * (Math.min(f, 1796) - 1784);
  const ex = inCubic(fprog(t, 1796, 1808));
  put(outLine.el, { o: outOn ? 1 : 0, y: 760 * ex, s: cr });
  put(outLab.el, { o: outOn ? 1 : 0, y: -190 * ex, s: cr });
  settle(outLine.pct, t, [0]);
  settle(outLine.fewer, t, [0, 0]);

  // ---- the sheet: whole to f1853, the dog-ear from the downbeat f1854, yanked f1865–f1870, gone from f1871 ----
  const sheetOn = f < 1871 - 1e-6;
  setStyle(sheet, "display", sheetOn ? "" : "none");
  setStyle(sheetShadow, "display", sheetOn ? "" : "none");
  if (sheetOn) {
    // the line's creep (f1809–f1863, then held)
    put(line, { s: 1 + 0.012 * fprog(t, 1809, 1863) });
    // the words settle on their cues; from "wrappers." the window pushes them apart
    const open = f >= 1834 - 1e-6;
    const ww = open ? 12 + 372 * outCubic(fprog(t, 1834, 1841)) : 0;
    const extra = open ? 32 + ww + 32 - SPACE : 0;
    WORDS.forEach(([, off, cue, side], i) => {
      setStyle(words[i].el, "left", px(L0 + off + (side * extra) / 2));
      settle(words[i], t, [cue]);
    });
    // the window between "for" and "wrappers.", and the product pill across its bottom edge
    put(win.el, { o: open ? 1 : 0 });
    const ps = slap(t, 1838, 1.25, 3);
    put(pill.el, { o: open && ps != null ? 1 : 0, s: ps ?? 1 });
    if (open) {
      const wx = L0 + 602.3 - extra / 2 + FOR_W + 32;
      win.set(wx, WIN_CY - WIN_H / 2, ww, WIN_H);
      const [key, at] = FLASH.reduce((cur, e) => (f >= e[1] - 1e-6 ? e : cur), FLASH[0]);
      if (key === "sales") win.show("r3-ad", 2 + Math.round(f - 1846), { scale: 0.31, left: -18, top: -4 });
      else win.show(`r3-${key}`, 6 + Math.round(f - at), { scale: 384 / 916 }); // the whole prepared frame, centred
      if (ps != null) {
        pill.set(key);
        setStyle(pill.el, "left", px(wx + ww / 2 - pill.w / 2));
      }
    }
    // the stiff dog-ear: pops on the downbeat (f1854), overshoots, creeps; the hinge's shade goes with the yank
    const d = f >= 1854 - 1e-6 ? 330 * snapEase(fprog(t, 1853, 1860)) + 24 * outQuad(fprog(t, 1860, 1865)) : 0;
    peel(C0, [C0[0] + N[0] * d, C0[1] + N[1] * d], undefined, { foot: f < 1865 - 1e-6 });
    // the yank on "Konect": one rigid sheet, pivoting on the f1865 grip, with its shadow on the end card
    yank(sheet, t, 1865, 1871, G1865, { shadow: sheetShadow });
  }

  // ---- the end card: its creep (f1868–f1949), the lockup's spring as the sheet leaves, the pill, address, arrow ----
  put(endEl, { s: 1 + 0.03 * fprog(t, 1868, 1949) });
  put(lock, { s: slap(t, 1869, 0.94, 5) ?? 0.94 });
  const bs = slap(t, 1879, 1.3, 3);
  put(by, { o: bs == null ? 0 : 1, s: bs ?? 1 });
  settle(url, t, [1884]);
  arrow.draw(outQuint(fprog(t, 1897, 1903)));
}
