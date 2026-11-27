// What the Konect scenes share: colours, timing helpers, the type moves, labels and arrows, the peel, footage
// tiles and the device composite (a drawn screen pinned into filmed footage, under the real hands).
// Every frame is a pure function of the film time t.
import { clamp, clipImg, el, frameUrl, lerp, prog, put, setSrc, setStyle } from "../lib.js";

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
/** In-out with a small overshoot past the end (about 3.5%) that settles. */
export const snapEase = (x) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const c = 1.9;
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
};
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const outQuint = (x) => 1 - (1 - x) ** 5;
export const inQuad = (x) => x * x;
/** Exponential interpolation of a scale, so a zoom looks even. */
export const zoom = (s0, s1, p) => s0 * (s1 / s0) ** p;
/** A damped jolt: offset `amp` px at `at`, ringing out over about 6 frames. */
export const jolt = (t, at, amp = 8) => {
  const u = (t - at) / F;
  return u < 0 || u > 10 ? 0 : amp * Math.exp(-u / 2.2) * Math.cos(u * 1.1);
};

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
 * Brings words in at their times: full opacity, rising from 0.45 em below inside their own mask.
 * times[i] is when word i starts; `lead` frames early (mid-phrase cues are measured to about ±2 frames).
 */
export function rise(lk, t, times, { lead = 0, dur = 15 * F, size } = {}) {
  const em = size ?? parseFloat(lk.el.style.fontSize);
  lk.words.forEach((w, i) => {
    const a = times[i] - lead * F;
    if (t < a) return put(w.inner, { o: 0 });
    const p = riseEase(prog(t, a, a + dur));
    put(w.inner, { y: (1 - p) * 0.62 * em });
  });
}

/** Words leave by splitting apart: halves accelerate away from the middle over 12 frames. */
export function splitOut(lk, t, at, dist = 420) {
  const p = prog(t, at, at + 12 * F) ** 2;
  const n = lk.words.length;
  lk.words.forEach((w, i) => {
    if (p <= 0) return;
    const dir = i < n / 2 ? -1 : 1;
    put(w.mask, { x: dir * p * dist });
  });
}

/** A mono label with a square marker (the site's kicker). */
export function label(parent, text, { x = M, y = 1080 - 96 - 40, color = C.paper } = {}) {
  const e = box(parent, "k-label", x, y, null, null, `<i></i><span>${text}</span>`);
  e.style.color = color;
  return e;
}

/**
 * A word list (the reference's device): items stacked at (x, y), the active one bright with a dot beside it,
 * the rest grey. set(i, t) makes item i active; the dot snaps to it in 5 frames; colours switch on the frame.
 */
export function wordList(parent, items, { x = M, y = 0, size = 44, lead = 1.3, weight = 400, on = C.paper, off = "#5e5e5b", dot = "#ffe14d", font = "Space Grotesk" } = {}) {
  const e = box(parent, "k-list", x, y);
  const step = size * lead;
  const rows = items.map((s, i) => {
    const r = box(e, "k-list-item", 0, i * step, null, null, s);
    Object.assign(r.style, { font: `${weight} ${size}px/1 "${font}", sans-serif`, color: off, letterSpacing: "-0.02em", whiteSpace: "nowrap" });
    return r;
  });
  const d = box(e, "k-list-dot", -size * 0.62, 0, size * 0.26, size * 0.26);
  Object.assign(d.style, { borderRadius: "50%", background: dot });
  let cur = -1;
  return {
    el: e,
    rows,
    step,
    /** active item i (a float moves the dot between items); `from` is where the dot was, `at` when it left */
    set(i, t = 0, from = i, at = 0) {
      const k = Math.round(i);
      if (k !== cur) {
        rows.forEach((r, j) => setStyle(r, "color", j === k ? on : off));
        cur = k;
      }
      const p = snapEase(prog(t, at, at + 5 * F));
      put(d, { y: lerp(from, i, p) * step + size * 0.37 });
    },
  };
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
  shaft.style.strokeDasharray = `${L}`;
  const hl = 2 * h;
  chevron.style.strokeDasharray = `${hl}`;
  const draw = (p) => {
    setStyle(shaft, "stroke-dashoffset", `${(L * (1 - clamp(p / 0.8))).toFixed(1)}`);
    setStyle(chevron, "stroke-dashoffset", `${(hl * (1 - clamp((p - 0.7) / 0.3))).toFixed(1)}`);
  };
  draw(0);
  return { el: svg, draw };
}

// ---------- the peel ----------

/**
 * A die-cut sticker of size w x h whose `corner` ([x, y], one of its corners) can be pulled to a grip point.
 * The fold is the perpendicular bisector of corner and grip; the part on the corner's side is reflected over it
 * and shown as the sticker's back: liner colour shaded like a curl (dark in the bend, a bright rim where the
 * bend catches the light, darkening toward the tip), a soft shadow cast under it, and a shadow on whatever is
 * uncovered near the fold. `face` is the element being peeled; the caller puts what is underneath beneath it.
 * The flap layers go into `layer` (default: the face's parent) at [x, y], so a flap can pass over neighbours.
 */
export function peeler(face, w, h, { layer, x = face.offsetLeft, y = face.offsetTop, back = C.liner, cast = 0.34, blur = 9 } = {}) {
  const host = layer ?? face.parentElement;
  // every layer spans a large box around the sticker: a flap can reach well outside it
  const P = 2.2; // margin, in sticker sizes
  const BX = -P * w, BY = -P * h, BW = (1 + 2 * P) * w, BH = (1 + 2 * P) * h;
  const mk = (parent, cls) => {
    const e = el("div", cls, parent);
    Object.assign(e.style, { left: `${x + BX}px`, top: `${y + BY}px`, width: `${BW}px`, height: `${BH}px` });
    return e;
  };
  const contactEl = mk(host, "k-flap");
  const blurWrap = el("div", "k-flap-blur", host);
  Object.assign(blurWrap.style, { left: "0px", top: "0px", filter: `blur(${blur}px)` });
  const castEl = mk(blurWrap, "k-flap");
  castEl.style.background = `rgb(0 0 0 / ${cast})`;
  const backEl = mk(host, "k-flap");
  const all = [contactEl, castEl, backEl];
  const RECT = [[0, 0], [w, 0], [w, h], [0, h]];
  const poly = (pts, dx = 0, dy = 0) => (pts.length > 2 ? `polygon(${pts.map((p) => `${(p[0] - BX + dx).toFixed(2)}px ${(p[1] - BY + dy).toFixed(2)}px`).join(",")})` : "polygon(0 0,0 0,0 0)");
  // a linear gradient along unit direction n whose stops are given in px of distance from the line through m
  const grad = (n, m, stops) => {
    const ang = (Math.atan2(n[0], -n[1]) * 180) / Math.PI;
    const a = (ang * Math.PI) / 180;
    const L = Math.abs(BW * Math.sin(a)) + Math.abs(BH * Math.cos(a));
    const c = [BX + BW / 2, BY + BH / 2];
    const s0 = (m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] + L / 2;
    return `linear-gradient(${ang.toFixed(3)}deg, ${stops.map(([col, d]) => `${col} ${(s0 + d).toFixed(2)}px`).join(", ")})`;
  };
  const mixc = (hex, k) => {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgb(${v.map((c) => Math.round(Math.min(255, c * k))).join(" ")})`;
  };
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
  const local = (pts) => (pts.length > 2 ? `polygon(${pts.map((p) => `${p[0].toFixed(2)}px ${p[1].toFixed(2)}px`).join(",")})` : "polygon(0 0,0 0,0 0)");
  /** corner: the corner being pulled; grip: where it is now (both in sticker px). Returns nothing. */
  return function set(corner, grip) {
    const dx = grip[0] - corner[0], dy = grip[1] - corner[1];
    const d = Math.hypot(dx, dy);
    if (d < 0.5) {
      setStyle(face, "clip-path", "none");
      for (const e of all) setStyle(e, "visibility", "hidden");
      return;
    }
    const n = [dx / d, dy / d]; // from the corner toward the grip
    const m = [(corner[0] + grip[0]) / 2, (corner[1] + grip[1]) / 2]; // on the fold
    // what stays: the part away from the corner
    setStyle(face, "clip-path", local(cut(RECT, m, n, 1)));
    // what is uncovered, and the lifted part (the same, reflected over the fold; it may leave the sticker's box)
    const uncovered = cut(RECT, m, n, -1);
    const lifted = uncovered.map((p) => {
      const s = (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1];
      return [p[0] - 2 * s * n[0], p[1] - 2 * s * n[1]];
    });
    const vis = lifted.length > 2 ? "visible" : "hidden";
    for (const e of all) setStyle(e, "visibility", vis);
    if (vis === "hidden") return;
    const D = d / 2; // how far the tip of the flap is from the fold
    setStyle(backEl, "clip-path", poly(lifted));
    setStyle(backEl, "background", grad(n, m, [[mixc(back, 0.72), 0], [mixc(back, 1.04), Math.min(9, D * 0.1)], [back, Math.min(70, D * 0.32)], [mixc(back, 0.9), D]]));
    setStyle(castEl, "clip-path", poly(lifted, n[0] * 8 + 3, n[1] * 8 + 9));
    setStyle(contactEl, "clip-path", poly(uncovered));
    setStyle(contactEl, "background", grad(n, m, [["rgb(0 0 0 / 0)", -Math.min(80, D * 0.7)], ["rgb(0 0 0 / 0.36)", 0]]));
  };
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
