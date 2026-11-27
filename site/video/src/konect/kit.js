// What the Konect scenes share: the colours, the voiceover clock, lines of words that come in as they are
// said, the pointer and the phone.
import { ease, el, prog, put } from "../lib.js";
import { VO } from "./vo.js";

export const INK = "#0b0d0e";
export const PAPER = "#f4f4f1";
export const GREEN = "#008746";
export const LIME = "#2bb673";
export const ALERT = "#e15a3b";

/** When word `i` of line `n` (from 1) of the voiceover starts, in seconds. */
export const said = (n, i) => VO[n - 1].words[i][1];
/** The start times of words i..j of line n. */
export const saidAll = (n, i, j) => VO[n - 1].words.slice(i, j + 1).map((w) => w[1]);

/** An absolutely placed box. */
export function box(parent, cls, x, y, w, h, html) {
  const e = el("div", cls, parent, html);
  e.style.position = "absolute";
  e.style.left = `${x}px`;
  e.style.top = `${y}px`;
  if (w != null) e.style.width = `${w}px`;
  if (h != null) e.style.height = `${h}px`;
  return e;
}

/** A line of text at (x, y), one span a word. Returns the line and its words. */
export function line(parent, cls, text, x, y, w) {
  const e = box(parent, `k-line ${cls}`, x, y, w);
  const words = text.split(" ").map((word, i, all) => {
    const s = el("span", "k-w", e, word);
    if (i < all.length - 1) e.append(" ");
    return s;
  });
  return { el: e, words };
}

// pictures land a touch before the word does
const LEAD = 0.07;

/** Brings each word in at its time: up from below, out of a blur. */
export function say(words, t, times, { dur = 0.42, dy = 26, blur = 9, o = 1 } = {}) {
  words.forEach((w, i) => {
    const a = ease.expo(prog(t, times[i] - LEAD, times[i] - LEAD + dur));
    put(w, { o: a * o, y: (1 - a) * dy, blur: (1 - a) * blur });
  });
}

/** Takes a whole block away at `at`: up and out of focus. Returns what is left of it, 1 to 0. */
export function leave(e, t, at, dur = 0.3, dy = -22) {
  const b = ease.inOutCubic(prog(t, at, at + dur));
  put(e, { o: 1 - b, y: b * dy, blur: b * 10 });
  return 1 - b;
}

export const CHECK = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.4l3.1 3.1 6.5-7"/></svg>`;

export function pointer(parent) {
  return box(parent, "k-pointer", 0, 0, 44, 44, `<svg viewBox="0 0 24 24" width="44" height="44"><path d="M5 2.5v17.2l4.5-4.2 2.9 6.6 2.9-1.3-2.9-6.5h6.3z" fill="#fff" stroke="#0b0d0e" stroke-width="1.4" stroke-linejoin="round"/></svg>`);
}

// ---------- the phone ----------

export const PHONE_W = 380;
export const PHONE_H = 780;

/** The Konect chat on a phone, 380 x 780 at scale 1. Returns its parts; `thread` is 360 px wide. */
export function phone(parent) {
  const root = box(parent, "k-phone", 0, 0, PHONE_W, PHONE_H);
  const screen = el("div", "k-phone-screen", root);
  el("div", "k-phone-island", screen);
  const head = el("div", "k-phone-head", screen, `<img src="assets/konect/icon.png" width="34" height="34" alt=""><div><b>Konect</b><span class="k-phone-sub"></span></div>`);
  const sub = head.querySelector(".k-phone-sub");
  const thread = el("div", "k-phone-thread", screen);
  const composer = el("div", "k-phone-composer", screen, `<span class="k-phone-input"></span><i>${`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3.5M3.8 7.4L8 3.2l4.2 4.2"/></svg>`}</i>`);
  return { root, screen, sub, thread, input: composer.querySelector(".k-phone-input"), send: composer.querySelector("i") };
}

/** A chat bubble in a phone's thread, `y` px down it. */
export function bubble(thread, side, y, html) {
  const b = el("div", `k-bubble k-bubble--${side}`, thread, html);
  b.style.top = `${y}px`;
  return b;
}
