// What the Konect scenes share: colours, timing helpers, the type moves, labels and arrows, the peel, footage
// tiles and the device composite (a drawn screen pinned into filmed footage, under the real hands).
// Every frame is a pure function of the film time t.
import { clamp, clipImg, el, frameUrl, prog, put, setSrc, setStyle } from "../lib.js";

export const C = { ink: "#0a0a0a", paper: "#fafaf7", green: "#008746", lime: "#2bb673", orange: "#e15a3b", liner: "#f0eee8" };
export const F = 1 / 30; // one frame
export const M = 120; // side margin

// ---------- timing ----------

/** Eased progress of a move that starts at `a` and lasts `d` seconds. */
export const run = (t, a, d, e = (x) => x) => e(prog(t, a, a + d));
/** The word rise: 75% of the travel in the first third, settled by the end. */
export const riseEase = (x) => 1 - (1 - x) ** 3.42;
/** Fast at both ends, slow in the middle: the reference's colour-edge wipe. */
export const wipeEase = (x) => clamp(x + 0.15 * Math.sin(2 * Math.PI * x));
/** An out-back ease (c = 1.9): it passes the end, peaks about 12% past it near x = 0.56, then settles back. */
export const snapEase = (x) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const outQuint = (x) => 1 - (1 - x) ** 5;
export const inQuad = (x) => x * x;
export const outQuad = (x) => 1 - (1 - x) ** 2;
export const outCubic = (x) => 1 - (1 - x) ** 3;
export const inCubic = (x) => x * x * x;
/** Film frame of time t (t is a whole frame / 30 when rendering). */
export const frame = (t) => Math.round(t * 30 * 1000) / 1000;
/** Progress from frame a to frame b, clamped. */
export const fprog = (t, a, b) => clamp((frame(t) - a) / (b - a));
/**
 * A sticker slapped down on frame `a`: hidden before it, it appears at scale s0 and lands at 1 on frame a + n
 * (inQuad), then settles with a small damped ring. Returns the scale, or null while hidden.
 */
export const slap = (t, a, s0 = 1.3, n = 3) => {
  const f = frame(t);
  if (f < a - 1e-6) return null;
  if (f < a + n) return s0 + (1 - s0) * inQuad((f - a) / n);
  const u = f - a - n;
  return 1 - 0.018 * Math.exp(-u / 2) * Math.cos(1.3 * u);
};
/** Exponential interpolation of a scale, so a zoom looks even. */
export const zoom = (s0, s1, p) => s0 * (s1 / s0) ** p;
/** A damped jolt: offset `amp` px at `at`, ringing out over about 6 frames. */
export const jolt = (t, at, amp = 8) => {
  const u = (t - at) / F;
  return u < 0 || u > 10 ? 0 : amp * Math.exp(-u / 2.2) * Math.cos(u * 1.1);
};

// ---------- round 4: small timing helpers (kit-r4.md §2.2) ----------

/** b1's caret rhythm: on for frames 0–14 of every 30. (b1.js keeps its own `caret`.) */
export const caretOn = (f) => Math.floor(f + 1e-6) % 30 < 15;
/** Words (or characters) of a typed string shown on frame f: none before a, then `per` more every `every` frames,
 *  capped at n. b1's reply is typedWords(f, 45, n); b3's pill typedWords(f, 443, 10); b5's message typedWords(f, 944, 13). */
export const typedWords = (f, a, n, every = 2, per = 2) => (f < a - 1e-6 ? 0 : Math.min(n, per * (Math.floor((f - a) / every + 1e-6) + 1)));
/** The same rule for characters: b5's sub-line typedChars(f, 825, 13, 1, 2); b6's composer typedChars(f, 1003, 27, 2, 1). */
export const typedChars = typedWords;
/** b1's local `rise`, exported: hidden before frame a, then y dy → 0 over 5 frames (riseEase). No fade. Sets the
 *  element's transform with put(), so the caller must not put() the same element again that frame. */
export function rise(e, t, a, dy = 12) {
  const f = frame(t);
  put(e, { o: f >= a - 1e-6 ? 1 : 0, y: dy * (1 - riseEase(fprog(t, a, a + 5))) });
}
/** A left-to-right print (b1's "pay"): clip-path inset reveal over n frames from frame a, outCubic. Returns p. */
export function printReveal(e, t, a, n = 5) {
  const p = outCubic(fprog(t, a, a + n));
  setStyle(e, "clip-path", `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`);
  return p;
}

// ---------- round 4: cameras (kit-r4.md §2.3) ----------

const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

/** Places `el` (transform-origin 0 0) so local point P shows at screen point S at scale k: screen = S + k·(local − P). */
export function cam2(el, k, P, S) {
  setStyle(el, "transform-origin", "0 0");
  setStyle(el, "transform", `translate(${(S[0] - k * P[0]).toFixed(4)}px, ${(S[1] - k * P[1]).toFixed(4)}px) scale(${k.toFixed(6)})`);
}

/** A key-table camera. keys: [{ f, k, P: [x, y], S: [x, y], ease? }], sorted by f. Before the first key and after the
 *  last, held. Between keys i and i+1: u = (keys[i+1].ease ?? linear)((f − f_i) / (f_{i+1} − f_i)),
 *  k = zoom(k_i, k_{i+1}, u), P and S by lerp. A hold is two keys with equal values. Returns { k, P, S }. */
export function camKeys(keys, f) {
  const at = (c) => ({ k: c.k, P: [c.P[0], c.P[1]], S: [c.S[0], c.S[1]] });
  if (f <= keys[0].f) return at(keys[0]);
  const last = keys[keys.length - 1];
  if (f >= last.f) return at(last);
  let i = 0;
  while (f >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1];
  const u = (b.ease ?? ((x) => x))((f - a.f) / (b.f - a.f));
  return { k: zoom(a.k, b.k, u), P: lerp2(a.P, b.P, u), S: lerp2(a.S, b.S, u) };
}

/** The exponential dive into a local rect (design-b3 §5.11). c0 = { k, P, S } is the camera at frame f0; rect =
 *  [x, y, w, h] in local px with h = w·9/16. With r = 1920 / (c0.k·w), q0 = c0.S + c0.k·([x, y] − c0.P) and
 *  F = q0·r / (r − 1): z = r ** ease(clamp((f − f0) / (f1 − f0))), and the result is
 *  { k: c0.k·z, P: c0.P, S: F + z·(c0.S − F) }. For f ≥ f1 it returns exactly k = 1920 / w,
 *  S = k·(c0.P − [x, y]), so the rect is (0, 0, 1920, 1080) with no float drift. */
export function diveTo(c0, rect, f, f0, f1, ease = inQuad) {
  const [x, y, w] = rect;
  const P = [c0.P[0], c0.P[1]];
  if (f >= f1) {
    const k = 1920 / w;
    return { k, P, S: [k * (P[0] - x), k * (P[1] - y)] };
  }
  const r = 1920 / (c0.k * w);
  const q0 = [c0.S[0] + c0.k * (x - P[0]), c0.S[1] + c0.k * (y - P[1])];
  const F0 = [(q0[0] * r) / (r - 1), (q0[1] * r) / (r - 1)];
  const z = r ** ease(clamp((f - f0) / (f1 - f0)));
  return { k: c0.k * z, P, S: [F0[0] + z * (c0.S[0] - F0[0]), F0[1] + z * (c0.S[1] - F0[1])] };
}

// ---------- DOM ----------

/** An absolutely placed box. */
export function box(parent, cls, x = 0, y = 0, w, h, html) {
  const e = el("div", cls, parent, html);
  e.style.left = `${x}px`;
  e.style.top = `${y}px`;
  if (w != null) e.style.width = `${w}px`;
  if (h != null) e.style.height = `${h}px`;
  return e;
}

/** A flat field of colour filling the frame. */
export const field = (parent, colour) => {
  const f = box(parent, "k-field", 0, 0, 1920, 1080);
  f.style.background = colour;
  return f;
};

// ---------- type ----------

/** A .k-type box's baseline sits BASE em below its top (Space Grotesk 360 with konect.css, measured). */
export const BASE = 0.846;
/** The box top of a lockup of `size` px whose baseline is at `base`. Every round-4 lockup is placed with it. */
export const baseTop = (size, base) => base - BASE * size;

/**
 * A display line in Space Grotesk: one masked span per word so words can rise into place.
 * size in px; align "left" (x is the left edge), "center" (x is the middle) or "right".
 */
export function lockup(parent, text, { size = 88, color = C.ink, x = M, y = 0, align = "left", cls = "" } = {}) {
  const e = box(parent, `k-type ${cls}`, 0, y);
  e.style.fontSize = `${size}px`;
  e.style.color = color;
  const words = text.split(" ").map((w, i, all) => {
    const mask = el("span", "k-w", e);
    const inner = el("span", "", mask, w.replace(/'/g, "’"));
    if (i < all.length - 1) e.append(" ");
    return { mask, inner };
  });
  const width = () => e.getBoundingClientRect().width;
  const place = () => {
    const w = width();
    e.style.left = `${align === "center" ? x - w / 2 : align === "right" ? x - w : x}px`;
  };
  place();
  return { el: e, words, width, place };
}

/**
 * Words settle into place on their frames (round 3's type move): word i is hidden before frame frames[i], then
 * shown at full opacity, rising 0.24 x-height and growing from 94% to 100% over 5 frames. Nothing is masked
 * or faded. xh: the face's x-height as a fraction of its size (Space Grotesk 0.486, Geist 0.53).
 */
export function settle(lk, t, frames, { xh = 0.486 } = {}) {
  const size = parseFloat(lk.el.style.fontSize);
  const f = frame(t);
  lk.words.forEach((w, i) => {
    const a = frames[i];
    if (a == null || f < a - 1e-6) return put(w.inner, { o: 0 });
    const u = clamp((f - a) / 5);
    put(w.inner, { y: (1 - riseEase(u)) * 0.24 * xh * size, s: 0.94 + 0.06 * outQuint(u) });
  });
}

/** A mono label with a square marker (the site's kicker). align "right" (round 4): x is the right edge, so after
 *  insertion left = x − offsetWidth (fonts are loaded before init). */
export function label(parent, text, { x = M, y = 1080 - 96 - 40, color = C.paper, align = "left" } = {}) {
  const e = box(parent, "k-label", x, y, null, null, `<i></i><span>${text}</span>`);
  e.style.color = color;
  if (align === "right") e.style.left = `${x - e.offsetWidth}px`;
  return e;
}

/** A drawn arrow from (x1, y1) to (x2, y2): a stroke with a chevron head. draw(p) draws it in, 0 to 1. */
export function arrow(parent, x1, y1, x2, y2, { stroke = 14, color = C.ink, head = 0.9 } = {}) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const h = stroke * 3.2 * head;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "k-arrow");
  svg.setAttribute("width", "1920");
  svg.setAttribute("height", "1080");
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (s) => x2 - h * Math.cos(ang + s * 0.75), hy = (s) => y2 - h * Math.sin(ang + s * 0.75);
  svg.innerHTML = `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="square"/>
    <path d="M${hx(1)} ${hy(1)}L${x2} ${y2}L${hx(-1)} ${hy(-1)}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="square" stroke-linejoin="miter"/>`;
  parent.append(svg);
  const [shaft, chevron] = svg.querySelectorAll("path");
  // the gap is longer than the dash: with an equal gap a fully hidden path still showed its square cap as a dot
  shaft.style.strokeDasharray = `${L} ${L + 2 * stroke}`;
  const hl = 2 * h;
  chevron.style.strokeDasharray = `${hl} ${hl + 2 * stroke}`;
  const draw = (p) => {
    setStyle(shaft, "stroke-dashoffset", `${(L * (1 - clamp(p / 0.8))).toFixed(1)}`);
    setStyle(chevron, "stroke-dashoffset", `${(hl * (1 - clamp((p - 0.7) / 0.3))).toFixed(1)}`);
  };
  draw(0);
  return { el: svg, draw };
}

// ---------- the peel ----------

/**
 * The peel, round 3. A sticker (the element `face`, w x h, at [x, y] in `layer`'s coordinates) has a `corner`
 * pulled toward `grip` (sticker px). The fold is their perpendicular bisector. The face keeps the far side; the
 * lifted part becomes the flap: laid back over the fold but foreshortened (it lifts toward the camera) and with
 * its tip lagging, so its free edges curve. The flap's back has a crease at the fold, a highlight where the bend
 * catches the light and then its own colour; a lit edge; a soft shadow cast away from the light (`light`: the
 * direction shadows fall); and a soft shade on what is uncovered at the fold. set(corner, grip, release) draws
 * it; `release` {q, dx, dy, rot, sc} carries the free flap away (q 0..1) about its centroid.
 *
 * Round 4 (kit-r4.md §2.4), all defaults unchanged:
 * - backStops (stiff mode only): [[cssColour, offset], …], offset px from the fold along n, or "N%" of the stiff
 *   flap's depth L2 = stiff·S; replaces the shade() ramp of the flap's back.
 * - castO, castB: [min, max] (the clamp of 0.08·S and 0.12·S) or a function (d) => px of d = |grip − corner|; the
 *   release factor (1 + q) still multiplies either.
 * - edgeW: 0 hides the edge element entirely.
 * - set(corner, grip, release, { foot = true }): foot false hides the contact shade on the uncovered side of the fold.
 * - For a full-frame sheet pass margin: 0.5 (the flap boxes are (1 + 2·margin)·w wide).
 */
export function peeler2(face, w, h, { layer, x = 0, y = 0, back = C.paper, edge = "rgb(255 255 255 / 0.85)", edgeW = 2, light = [-0.7, 0.7], margin = 1.6, r = [18, 56], castO = [6, 22], castB = [8, 26], alpha = 0.22, stiff = 0, foot = [20, 0.18], backStops = null } = {}) {
  // stiff (round 4): 0 keeps round 3's curl; a number k in (0, 1] makes the flap a flat sheet lifted off the fold:
  // every point s px behind the fold lands k*s px past it (no tip lag, so the free edges stay straight), and its
  // back is one flat tone with a crease 6 px wide at the fold instead of a rolling highlight band.
  const host = layer ?? face.parentElement;
  const BX = -margin * w, BY = -margin * h, BW = (1 + 2 * margin) * w, BH = (1 + 2 * margin) * h;
  const mk = (parent) => {
    const e = el("div", "k-flap", parent);
    Object.assign(e.style, { left: `${x + BX}px`, top: `${y + BY}px`, width: `${BW}px`, height: `${BH}px` });
    return e;
  };
  const contact = mk(host);
  const group = el("div", "k-flap-group", host);
  const blurWrap = el("div", "k-flap-blur", group);
  const cast = mk(blurWrap);
  const edgeEl = mk(group);
  edgeEl.style.background = edge;
  if (!edgeW) edgeEl.style.display = "none"; // edgeW 0: no edge at all (b9)
  const backEl = mk(group);
  const all = [contact, group];
  const RECT = [[0, 0], [w, 0], [w, h], [0, h]];
  const NONE = "polygon(0 0,0 0,0 0)";
  const poly = (pts, dx = 0, dy = 0) => (pts.length > 2 ? `polygon(${pts.map((p) => `${(p[0] - BX + dx).toFixed(2)}px ${(p[1] - BY + dy).toFixed(2)}px`).join(",")})` : NONE);
  const local = (pts) => (pts.length > 2 ? `polygon(${pts.map((p) => `${p[0].toFixed(2)}px ${p[1].toFixed(2)}px`).join(",")})` : NONE);
  const grad = (n, m, stops) => {
    const ang = Math.atan2(n[0], -n[1]);
    const L = Math.abs(BW * Math.sin(ang)) + Math.abs(BH * Math.cos(ang));
    const c = [BX + BW / 2, BY + BH / 2];
    const s0 = (m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] + L / 2;
    return `linear-gradient(${((ang * 180) / Math.PI).toFixed(3)}deg, ${stops.map(([col, d]) => `${col} ${(s0 + d).toFixed(2)}px`).join(", ")})`;
  };
  const rgb = [1, 3, 5].map((i) => parseInt(back.slice(i, i + 2), 16));
  const shade = (k) => `rgb(${rgb.map((c) => Math.round(Math.min(255, c * k))).join(" ")})`;
  const cut = (pts, m, n, keep) => {
    const side = (p) => ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]) * keep;
    const out = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0) {
        const k = a / (a - b);
        out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
      }
    });
    return out;
  };
  // a cast shadow's offset or blur: today's clamp of k·S, or the caller's function of d = |grip − corner|
  const castPx = (c, k, S, d) => (typeof c === "function" ? c(d) : clamp(k * S, c[0], c[1]));
  // a backStops offset: px from the fold, or "N%" of the stiff flap's depth L2
  const stopAt = (o, L2) => (typeof o === "string" && o.trim().endsWith("%") ? (parseFloat(o) / 100) * L2 : o);
  return function set(corner, grip, release, { foot: footOn = true } = {}) {
    const dx = grip[0] - corner[0], dy = grip[1] - corner[1];
    const d = Math.hypot(dx, dy);
    if (d < 0.5) {
      setStyle(face, "clip-path", "none");
      for (const e of all) setStyle(e, "visibility", "hidden");
      return;
    }
    const n = [dx / d, dy / d];
    const m = [(corner[0] + grip[0]) / 2, (corner[1] + grip[1]) / 2];
    const sd = (p) => (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1];
    setStyle(face, "clip-path", local(cut(RECT, m, n, 1)));
    const lifted = cut(RECT, m, n, -1);
    if (lifted.length < 3) {
      for (const e of all) setStyle(e, "visibility", "hidden");
      return;
    }
    setStyle(contact, "visibility", footOn ? "visible" : "hidden");
    setStyle(group, "visibility", "visible");
    // the flap: each point of the lifted part's outline, s px from the fold, lands s2 px past it
    const sub = [];
    lifted.forEach((p, i) => {
      const q = lifted[(i + 1) % lifted.length];
      for (let k = 0; k < 12; k++) sub.push([p[0] + ((q[0] - p[0]) * k) / 12, p[1] + ((q[1] - p[1]) * k) / 12]);
    });
    const S = Math.max(1, ...sub.map((p) => -sd(p)));
    const ss = sub.map((p) => Math.max(0, -sd(p)));
    const flap = sub.map((p, i) => {
      const s = ss[i];
      const s2 = stiff ? stiff * s : 0.9 * s * (1 - 0.1 * (s / S) ** 2);
      return [p[0] + (s + s2) * n[0], p[1] + (s + s2) * n[1]];
    });
    // the lit edge: the free edges pushed out along their normals (points on the fold stay put)
    const cx = flap.reduce((a, p) => a + p[0], 0) / flap.length, cy = flap.reduce((a, p) => a + p[1], 0) / flap.length;
    const rim = flap.map((p, i) => {
      const a = flap[(i + flap.length - 1) % flap.length], b = flap[(i + 1) % flap.length];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]);
      const L = Math.hypot(nx, ny) || 1;
      nx /= L;
      ny /= L;
      if ((p[0] - cx) * nx + (p[1] - cy) * ny < 0) (nx = -nx), (ny = -ny);
      const k = edgeW * clamp(ss[i] / 6);
      return [p[0] + nx * k, p[1] + ny * k];
    });
    const rr = clamp(0.12 * d, r[0], r[1]);
    setStyle(backEl, "clip-path", poly(flap));
    const L2 = stiff * S; // the stiff flap's depth past the fold
    setStyle(backEl, "background", stiff
      ? grad(n, m, backStops ? backStops.map(([col, o]) => [col, stopAt(o, L2)]) : [[shade(0.8), 0], [shade(0.93), 2], [shade(1), 6], [shade(0.975), 0.5 * L2], [shade(0.95), L2]])
      : grad(n, m, [[shade(0.78), 0], [shade(0.86), 1.5], [shade(1), 0.4 * rr], [shade(0.94), rr], [shade(0.97), rr + 0.35 * S], [shade(0.95), 0.9 * S]]));
    if (edgeW) setStyle(edgeEl, "clip-path", poly(rim));
    const q = release?.q ?? 0;
    const o = castPx(castO, 0.08, S, d) * (1 + q);
    setStyle(cast, "clip-path", poly(flap, light[0] * o, light[1] * o));
    setStyle(cast, "background", `rgb(0 0 0 / ${(alpha - (alpha * 0.36) * clamp((S - 400) / 400)).toFixed(3)})`);
    setStyle(blurWrap, "filter", `blur(${(castPx(castB, 0.12, S, d) * (1 + q)).toFixed(2)}px)`);
    setStyle(contact, "clip-path", poly(lifted));
    setStyle(contact, "background", grad(n, m, [["rgb(0 0 0 / 0)", -foot[0]], [`rgb(0 0 0 / ${foot[1]})`, 0]]));
    if (q > 0) {
      setStyle(group, "transform-origin", `${(x + cx).toFixed(1)}px ${(y + cy).toFixed(1)}px`);
      setStyle(group, "transform", `translate(${(q * release.dx).toFixed(2)}px, ${(q * release.dy).toFixed(2)}px) rotate(${(q * release.rot).toFixed(3)}deg) scale(${(1 + (release.sc - 1) * q).toFixed(4)})`);
    } else setStyle(group, "transform", "none");
  };
}

/** The rigid pull-away of a whole sheet (b4 f757–f762, b9 f1865–f1870). p = inQuad(fprog(t, a, b)).
 *  `el`, the sheet group (face plus the peel's layer), takes, about `pivot` (screen px, the grip at frame a):
 *    translate(dx·p, dy·p) rotate(rot·p deg) scale(1 + grow·p).
 *  `shadow` (optional) is a full-sheet box placed under `el` in the same parent. It takes the same transform, plus a
 *  translate of (0.6, 0.8)·(14 + 60p) px, background rgb(0 0 0 / .30) and filter blur(18 + 30p px). It is hidden
 *  while p = 0 and never fades. Returns p.
 *  pivot is in the parent's px (screen px for a scene's full-frame group): each box's own left/top (as box() sets
 *  them) is subtracted for its transform-origin. Sets el's transform, so do not put() el while it runs. */
export function yank(el, t, a, b, pivot, { dx = -2300, dy = -1400, rot = -9, grow = 0.05, shadow = null } = {}) {
  const p = inQuad(fprog(t, a, b));
  const sheet = `translate(${(dx * p).toFixed(2)}px, ${(dy * p).toFixed(2)}px) rotate(${(rot * p).toFixed(3)}deg) scale(${(1 + grow * p).toFixed(4)})`;
  const origin = (e) => `${(pivot[0] - (parseFloat(e.style.left) || 0)).toFixed(2)}px ${(pivot[1] - (parseFloat(e.style.top) || 0)).toFixed(2)}px`;
  setStyle(el, "transform-origin", origin(el));
  setStyle(el, "transform", p > 0 ? sheet : "none");
  if (shadow) {
    const o = 14 + 60 * p;
    setStyle(shadow, "visibility", p > 0 ? "visible" : "hidden");
    setStyle(shadow, "background", "rgb(0 0 0 / 0.30)");
    setStyle(shadow, "filter", `blur(${(18 + 30 * p).toFixed(2)}px)`);
    setStyle(shadow, "transform-origin", origin(shadow));
    setStyle(shadow, "transform", `translate(${(0.6 * o).toFixed(2)}px, ${(0.8 * o).toFixed(2)}px) ${sheet}`);
  }
  return p;
}

/**
 * The outline arrow (the reference's), its tip at (tip, y). draw(p) draws it in, 0..1. Round 4 (kit-r4.md §2.7):
 * dir −1 (the default, today's arrow) points left, dir 1 points right; k scales the head (56k deep, 92k tall) and
 * the shaft (16k thick); tail is the shaft's end x (default tip − dir·136k). set({ tip, y, k, tail, stroke })
 * rebuilds the outline and its dasharray and keeps the current draw progress. Defaults draw today's arrow exactly.
 */
export function outlineArrow(parent, tip, y, { color = C.paper, stroke = 2.5, k = 1, dir = -1, tail } = {}) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "k-arrow");
  svg.setAttribute("width", "1920");
  svg.setAttribute("height", "1080");
  svg.innerHTML = `<path fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linejoin="miter" stroke-miterlimit="10"/>`;
  parent.append(svg);
  const path = svg.querySelector("path");
  const o = { el: svg, path, pts: null };
  const g = { tip, y, k, tail, stroke };
  let len = 0, drawn = 0;
  const build = () => {
    // the head's base is 56k behind the tip, away from where the arrow points (dir −1: to the right of the tip)
    const X = g.tip, Y = g.y, K = g.k, H = X - dir * 56 * K, T = g.tail ?? X - dir * 136 * K;
    const pts = [[X, Y], [H, Y - 46 * K], [H, Y - 8 * K], [T, Y - 8 * K], [T, Y + 8 * K], [H, Y + 8 * K], [H, Y + 46 * K]];
    len = pts.reduce((a, p, i) => a + Math.hypot(pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1]), 0);
    path.setAttribute("d", `M${pts.map((p) => p.join(" ")).join("L")}Z`);
    path.setAttribute("stroke-width", `${g.stroke}`);
    path.style.strokeDasharray = `${len.toFixed(1)} ${(len + 10).toFixed(1)}`;
    o.pts = pts;
  };
  o.draw = (p) => {
    drawn = p;
    setStyle(path, "stroke-dashoffset", (len * (1 - clamp(p))).toFixed(1));
  };
  o.set = (next = {}) => {
    for (const key of ["tip", "y", "k", "tail", "stroke"]) if (key in next) g[key] = next[key];
    build();
    o.draw(drawn);
  };
  build();
  o.draw(0);
  return o;
}

/** A made-up product's mark, d px, as SVG: Sales a ring, Support a half-disc, HR a rounded square, Finance three bars, Ops a disc. */
export function mark(key, d, colour) {
  const s = {
    sales: `<circle cx="50" cy="50" r="37.5" fill="none" stroke="${colour}" stroke-width="25"/>`,
    support: `<path d="M0 75A50 50 0 0 1 100 75Z" fill="${colour}"/>`,
    hr: `<rect x="7" y="7" width="86" height="86" rx="22" fill="${colour}"/>`,
    finance: `<rect x="0" y="57" width="22" height="43" fill="${colour}"/><rect x="39" y="29" width="22" height="71" fill="${colour}"/><rect x="78" y="0" width="22" height="100" fill="${colour}"/>`,
    ops: `<circle cx="50" cy="50" r="50" fill="${colour}"/>`,
    plain: `<rect x="17" y="17" width="66" height="66" fill="${colour}"/>`,
  }[key];
  return `<svg class="k-mark" viewBox="0 0 100 100" width="${d}" height="${d}">${s}</svg>`;
}

// ---------- footage ----------

const tracks = {};
/** Frame size of each prepared clip, from the clip manifest. */
export const SIZES = {};
/** Reads the clip manifest and loads the screen tracks of the clips that have them; call once before start(). */
export async function loadClips(path) {
  const manifest = await (await fetch(path)).json();
  for (const [s, c] of Object.entries(manifest)) {
    SIZES[s] = c.size;
    if (!c.screens) continue;
    const r = await fetch(`clips/${s}/track.json`);
    if (r.ok) tracks[s] = await r.json();
    else console.warn(`clips/${s}/track.json is missing: run konect-footage.ts --only ${s}`);
  }
}

/**
 * A footage tile: the clip fills a w x h box (cover, with the focus point [fx, fy] in 0..1 kept in view) and
 * never shows above 100% of its frame size. The clip's frame 0 plays at film time `start`, from `offset` s.
 */
export function tile(parent, slug, { x = 0, y = 0, w, h, radius = 24, size, focus = [0.5, 0.5], start = 0, offset = 0, loop = false } = {}) {
  const e = box(parent, "k-tile", x, y, w, h);
  e.style.borderRadius = `${radius}px`;
  const [cw, ch] = size;
  const s = Math.min(1, Math.max(w / cw, h / ch));
  const img = clipImg(e, slug, Math.round(cw * s), Math.round(ch * s), "k-tile-img");
  img.style.left = `${Math.round(clamp(w / 2 - cw * s * focus[0], w - cw * s, 0))}px`;
  img.style.top = `${Math.round(clamp(h / 2 - ch * s * focus[1], h - ch * s, 0))}px`;
  const o = { el: e, img, slug, start, offset, loop, scale: s };
  o.frame = (t) => setSrc(img, frameUrl(slug, Math.max(0, t - o.start + o.offset), { loop: o.loop }));
  return o;
}

/** A rounded box showing one prepared clip at a fixed scale. set(x, y, w, h, { r }) places it in screen px
 *  (r defaults to min(24, w / 2, h / 2)). show(slug, k, { size, scale = 1, left, top }) shows clip frame k
 *  (clipFrame) as an <img> of size·scale, at (left, top) inside the box, or centred when they are omitted;
 *  scale > 1 throws. hide() hides the image so only `fill` shows. size defaults to the clip's prepared size. */
export function clipWindow(parent, { fill = "#111" } = {}) {
  const e = box(parent, "kw", 0, 0, 0, 0);
  e.style.background = fill;
  const img = el("img", "", e);
  img.decoding = "sync";
  img.draggable = false;
  img.alt = "";
  img.style.visibility = "hidden";
  const o = { el: e, img, w: 0, h: 0 };
  o.set = (x, y, w, h, { r = Math.min(24, w / 2, h / 2) } = {}) => {
    o.w = w;
    o.h = h;
    setStyle(e, "left", `${x}px`);
    setStyle(e, "top", `${y}px`);
    setStyle(e, "width", `${w}px`);
    setStyle(e, "height", `${h}px`);
    setStyle(e, "border-radius", `${r}px`);
  };
  o.show = (slug, k, { size = SIZES[slug], scale = 1, left, top } = {}) => {
    if (scale > 1) throw new Error(`clipWindow: ${slug} at scale ${scale} would show footage above 100%`);
    const iw = size[0] * scale, ih = size[1] * scale;
    setStyle(img, "width", `${iw}px`);
    setStyle(img, "height", `${ih}px`);
    setStyle(img, "left", `${left ?? (o.w - iw) / 2}px`);
    setStyle(img, "top", `${top ?? (o.h - ih) / 2}px`);
    setStyle(img, "visibility", "visible");
    setSrc(img, frameUrl(slug, k / 30)); // = ui.js clipFrame(slug, k)
  };
  o.hide = () => setStyle(img, "visibility", "hidden");
  return o;
}

/** The 3x3 homography taking the rectangle (0,0)-(w,h) to the quad q (TL, TR, BR, BL). */
function homography(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  // unit square to quad; scale the input by 1/w, 1/h
  return [a / w, b / h, c, d / w, e / h, f, g / w, hh / h, 1];
}
export const matrix3d = (w, h, q) => {
  const [a, b, c, d, e, f, g, hh, i] = homography(w, h, q);
  const n = (v) => v.toFixed(9);
  return `matrix3d(${n(a)},${n(d)},0,${n(g)},${n(b)},${n(e)},0,${n(hh)},0,0,1,0,${n(c)},${n(f)},0,${n(i)})`;
};

/**
 * A filmed device with a drawn screen: the plate, the drawn screen (an element sw x sh px, pinned to the
 * tracked screen quad each frame), and on top the keyed foreground (fingers and the bezel's edge) from the
 * clip's alpha layer. Shown inside a box of w x h at `scale` (never above 1) with the clip offset by
 * [ox, oy] clip px. Returns {el, screen, frame(t)}; the caller fills `screen`.
 */
export function device(parent, slug, { x = 0, y = 0, w, h, radius = 24, size, scale = 1, ox = 0, oy = 0, start = 0, offset = 0, sw = 750, sh = 1334, screen = 0, fixed = false } = {}) {
  const e = box(parent, "k-tile k-device", x, y, w, h);
  e.style.borderRadius = `${radius}px`;
  const inner = box(e, "k-device-inner", 0, 0, size[0], size[1]);
  inner.style.transformOrigin = "0 0";
  inner.style.transform = `scale(${scale}) translate(${-ox}px, ${-oy}px)`;
  const plate = clipImg(inner, slug, size[0], size[1], "k-plate");
  const scr = box(inner, "k-screen", 0, 0, sw, sh);
  scr.style.transformOrigin = "0 0";
  const fg = clipImg(inner, slug, size[0], size[1], "k-plate k-fg");
  const o = { el: e, inner, screen: scr, plate, fg, slug, start, offset, sw, sh };
  // a locked-off shot (fixed: true) uses the screen's median position, which no passing head can disturb
  const tr = tracks[slug].quads[screen];
  const med = tr[0].map((_, c) => [0, 1].map((a) => {
    const v = tr.map((q) => q[c][a]).sort((p, q) => p - q);
    return v[v.length >> 1];
  }));
  o.quad = (t) => {
    if (fixed) return med;
    const k = clamp(Math.round(Math.max(0, t - o.start + o.offset) * 30), 0, tr.length - 1);
    return tr[k];
  };
  o.frame = (t) => {
    const lt = Math.max(0, t - o.start + o.offset);
    setSrc(plate, frameUrl(slug, lt));
    setSrc(fg, frameUrl(slug, lt, { layer: "a" }));
    setStyle(scr, "transform", matrix3d(sw, sh, o.quad(t)));
  };
  return o;
}
