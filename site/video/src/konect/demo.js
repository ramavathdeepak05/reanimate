// 32.6 – 44.5 s. The chat, up close: ask for an invoice to be sent, the reply needs approval, a tap
// approves it and it is logged. Drawn here, not filmed: the script's phone footage goes in its place.
import { ease, el, lerp, prog, put, setStyle, show } from "../lib.js";
import { CHECK, box, bubble, leave, line, phone, said, saidAll, say } from "./kit.js";
import { PHONE_AT } from "./fold.js";

export const name = "demo";
export const from = 32.6;
export const to = 44.5;

const AT = { x: 1190, y: 64, s: 1.22 };
const MSG = "Send the batch #402 invoice";
const TYPE = [33.7, 35.5];
const SEND = 35.8;
const CARD = said(6, 15) - 0.1; // the reply, on "We build it"
const TAP = said(6, 32); // "approves"
const SWAP = said(6, 24) - 0.25;

let bg, ph, hello, mine, dots, card, pill, btn, done, thumb, ring, tapAt;
let g1, small, big1, big2, chips, g2, m1, m2, small2, small3, label;

export function init(root) {
  bg = box(root, "k-field", 0, 0, 1920, 1080);
  g1 = box(root, "", 0, 0, 1920, 1080);
  small = line(g1, "k-small k-on-green", "Not another tool to fiddle with.", 140, 236);
  big1 = line(g1, "k-big k-on-green", "A managed", 134, 316);
  big2 = line(g1, "k-big k-on-green", "service.", 134, 462);
  const row = box(g1, "k-pills", 140, 690);
  chips = ["We build it", "Connect it", "Keep it running"].map((c) => el("span", "", row, c));

  g2 = box(root, "", 0, 0, 1920, 1080);
  m1 = line(g2, "k-big k-on-green", "Managed for you.", 134, 316);
  m2 = line(g2, "k-big k-on-green", "Approved by you.", 134, 462);
  small2 = line(g2, "k-small k-on-green", "Your team types what they need,", 140, 660);
  small3 = line(g2, "k-small k-on-green", "and approves what matters.", 140, 716);
  label = box(root, "k-label", 140, 968, null, null, "Konect · approval flow");

  ph = phone(root);
  ph.sub.textContent = "4 systems connected";
  hello = bubble(ph.thread, "l", 14, "What do you need?");
  mine = bubble(ph.thread, "r", 76, MSG);
  dots = bubble(ph.thread, "l", 138, `<span class="k-dots"><i></i><i></i><i></i></span>`);
  card = bubble(ph.thread, "card", 138, `<header><b>Invoice · Batch #402</b><span>38 line items · $12,480.00</span></header>
    <div class="k-pill"></div>
    <button type="button">Approve</button>
    <div class="k-done"><em>${CHECK}</em>Logged to audit trail</div>`);
  pill = card.querySelector(".k-pill");
  btn = card.querySelector("button");
  done = card.querySelector(".k-done");
  thumb = box(ph.root, "k-thumb", 0, 0, 76, 76);
  ring = box(ph.root, "k-ring", 0, 0, 76, 76);
  // the middle of the button, in the phone's own coordinates
  tapAt = [btn.offsetWidth / 2, btn.offsetHeight / 2];
  for (let e = btn; e !== ph.root; e = e.offsetParent) {
    tapAt[0] += e.offsetLeft;
    tapAt[1] += e.offsetTop;
  }
}

export function render(t) {
  // the green opens from where the phone is; the phone grows into its place
  const w = ease.inOutCubic(prog(t, from, from + 0.75));
  setStyle(bg, "clip-path", w < 1 ? `circle(${(w * 2300).toFixed(0)}px at 1570px 540px)` : "none");
  put(ph.root, { x: lerp(PHONE_AT.x, AT.x, w), y: lerp(PHONE_AT.y, AT.y, w), s: lerp(1, AT.s, w), raw: "" });

  // the phone
  const n = Math.round(MSG.length * prog(t, TYPE[0], TYPE[1]));
  const typed = t < SEND ? MSG.slice(0, n) : "";
  if (ph.input._t !== typed) {
    ph.input.textContent = ph.input._t = typed;
    ph.input.classList.toggle("is-empty", !typed);
  }
  ph.send.classList.toggle("is-on", typed.length > 0);
  const s = ease.expo(prog(t, SEND, SEND + 0.45));
  put(mine, { o: prog(t, SEND, SEND + 0.1), y: (1 - s) * 60, s: lerp(0.9, 1, s) });
  const d = prog(t, SEND + 0.4, SEND + 0.6) * (1 - prog(t, CARD - 0.12, CARD));
  put(dots, { o: d });
  dots.style.setProperty("--k", ((t * 1.6) % 1).toFixed(3));
  const c = ease.expo(prog(t, CARD, CARD + 0.55));
  put(card, { o: c, y: (1 - c) * 24, s: lerp(0.96, 1, c) });
  const ok = t >= TAP + 0.16;
  if (card._ok !== ok) {
    card._ok = ok;
    pill.textContent = ok ? "Sent" : "Needs approval";
    pill.classList.toggle("is-ok", ok);
    show(btn, !ok);
    show(done, ok);
  }
  const pop = ok ? ease.outBack(prog(t, TAP + 0.16, TAP + 0.5)) : 1;
  put(pill, { s: lerp(0.8, 1, pop) });
  put(done, { o: pop, y: (1 - pop) * 8 });
  // the tap
  const reach = ease.inOutCubic(prog(t, TAP - 0.8, TAP - 0.1));
  const press = prog(t, TAP - 0.08, TAP) * (1 - prog(t, TAP + 0.06, TAP + 0.2));
  put(thumb, { o: prog(t, TAP - 0.8, TAP - 0.55) * (1 - prog(t, TAP + 0.3, TAP + 0.6)), x: tapAt[0] - 38 + (1 - reach) * 110, y: tapAt[1] - 38 + (1 - reach) * 230, s: 1 - press * 0.18 });
  put(btn, { s: 1 - press * 0.04 });
  const r = ease.outCubic(prog(t, TAP, TAP + 0.5));
  put(ring, { o: t >= TAP ? 1 - r : 0, x: tapAt[0] - 38, y: tapAt[1] - 38, s: lerp(0.6, 2.4, r) });

  // the words beside it
  say(small.words, t, [said(6, 2), said(6, 3), said(6, 4), said(6, 8), said(6, 9), said(6, 10)]);
  say(big1.words, t, saidAll(6, 12, 13), { dy: 60 });
  say(big2.words, t, saidAll(6, 14, 14), { dy: 60 });
  [said(6, 16), said(6, 18), said(6, 21)].forEach((at, k) => {
    const a = ease.outBack(prog(t, at - 0.07, at + 0.35));
    put(chips[k], { o: prog(t, at - 0.07, at + 0.08), s: lerp(0.8, 1, a), y: (1 - a) * 14 });
  });
  leave(g1, t, SWAP);
  const m = said(6, 24) + 0.1;
  say(m1.words, t, [m, m + 0.14, m + 0.28], { dy: 60 });
  say(m2.words, t, [TAP + 0.1, TAP + 0.24, TAP + 0.38], { dy: 60 });
  say(small2.words, t, [said(6, 24), said(6, 25), said(6, 27), said(6, 28), said(6, 29), said(6, 30)]);
  say(small3.words, t, saidAll(6, 31, 34));
  put(label, { o: prog(t, from + 0.9, from + 1.4) * 0.7 });
}
