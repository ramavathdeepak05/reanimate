// 0 – 4.94 s. "That AI tool you pay for every month? Check what's inside." / "It's one of the…"
// S1 0–1.21   The made-up product, Sales AI: its violet brand panel beside a man using it (real footage); the
//             "AI-powered" sticker is slapped across the seam.
// S2 1.21–2.36 What it costs: the footage drops into a tile and price stickers are slapped on, one a month.
// S3 2.36–TOUCH "Check what's inside." on ink beside the footage; his finger comes down to the screen.
// S4 TOUCH–4.94 Cut on the touch to the product's skin, large: the badge pops off, the corner lifts, and from
//             H1 the whole skin peels away while the camera pulls back from the plain chat underneath to the
//             row of five products it sits in; on the last frame it is exactly b2's first.
import { lerp, prog, put } from "../lib.js";
import { C, F, SIZES, box, inOut, inQuad, jolt, lockup, peeler, rise, snapEase, tile, zoom } from "./kit.js";
import { at } from "./cues.js";
import { H1 } from "./shots.js";
import { BAND, ROW, WRAPPERS, badge, icon, plain, priceSticker, skin, slotX } from "./ui.js";

export const name = "b1";
export const from = 0;
export const to = 4.94;

const S2 = 1.212, S3 = 2.355; // cuts on the music's beats
export const TOUCH = 3.5; // his finger meets the screen: clip frame 46 is the last frame before the cut
const P = WRAPPERS[0];
const SPLIT = 820; // the seam between the brand panel and the footage, on a column line
const CLIP0 = 100 / 30; // S1 and S2 play the clip from its frame 101

let s1, s1pic, s1icon, s1name, s1tag, s1badge;
let s2, s2pic, stickers;
let s3, s3pic, check;
let s4, world, sk, peel, others;

const SLAPS = () => [at(1, "pay"), at(1, "every") - F, at(1, "month?") - F, 2.21];
const PILE = [[0, 0, -3], [30, -34, 4], [-22, 26, -1.5], [40, 14, 2.5]]; // offsets and turns of the stickers

export function init(root) {
  // ---- S1 ----
  s1 = box(root, "k-panel", 0, 0, 1920, 1080);
  const violet = box(s1, "k-panel", 0, 0, SPLIT, 1080);
  violet.style.background = P.hue;
  s1icon = icon(violet, P, { x: 120, y: 120, size: 96 });
  s1tag = lockup(violet, P.tag, { size: 38, color: "#fff", x: 120, y: 742, cls: "k-brand-tag" });
  s1name = lockup(violet, P.name, { size: 176, color: "#fff", x: 110, y: 812, cls: "k-brand-name" });
  s1pic = tile(s1, P.clip, { x: SPLIT, y: 0, w: 1920 - SPLIT, h: 1080, radius: 0, size: SIZES[P.clip], focus: [0.55, 0.5], offset: CLIP0 });
  s1badge = badge(s1, { x: SPLIT - 214, y: 286, font: 40 });

  // ---- S2 ----
  s2 = box(root, "k-panel", 0, 0, 1920, 1080);
  s2.style.background = P.hue;
  s2pic = tile(s2, P.clip, { x: 120, y: 120, w: 880, h: 840, radius: 24, size: SIZES[P.clip], focus: [0.6, 0.45], offset: CLIP0 });
  // the stickers are slapped half onto the picture
  stickers = ["JAN", "FEB", "MAR", "APR"].map((m) => priceSticker(s2, P, m, { x: 800, y: 350 }));

  // ---- S3 ----
  s3 = box(root, "k-panel", 0, 0, 1920, 1080);
  s3.style.background = C.ink;
  s3pic = tile(s3, P.clip, { x: SPLIT, y: 0, w: 1920 - SPLIT, h: 1080, radius: 0, size: SIZES[P.clip], focus: [0.55, 0.5], start: S3, offset: 12 / 30 });

  // ---- S4: the skin over the plain chat, in a world the camera moves ----
  s4 = box(root, "k-panel", 0, 0, 1920, 1080);
  s4.style.background = C.ink;
  world = box(s4, "k-world", 0, 0);
  world.style.transformOrigin = "0 0";
  // the row as b2 has it: Sales AI first, then the four others (their badges come on in b2)
  others = WRAPPERS.map((p, i) => {
    plain(world, { x: slotX(i), y: ROW.y });
    if (i === 0) return null;
    const o = skin(world, p, { x: slotX(i), y: ROW.y, sizes: SIZES, offset: 1.3 * i });
    put(o.badge, { o: 0 });
    return o;
  }).filter(Boolean);
  sk = skin(world, P, { x: 0, y: ROW.y, sizes: SIZES, offset: CLIP0 });
  // the flap goes above every band, so it passes over its neighbours
  peel = peeler(sk.face, BAND.w, BAND.h, { layer: box(world, "k-world", 0, 0), x: 0, y: ROW.y });

  // the line stays across the cut from S3 to S4
  check = [lockup(root, "Check what's", { size: 88, color: C.paper, x: 120, y: 446 }), lockup(root, "inside.", { size: 88, color: C.paper, x: 120, y: 542 })];
}

/** A sticker slapped down at `a`: drops from 150% in 4 frames, squashes a touch, settles. */
const slap = (t, a) => {
  if (t < a) return null;
  const u = (t - a) / F;
  return u < 4 ? lerp(1.5, 1, inQuad(u / 4)) : 1 - 0.018 * Math.exp(-(u - 4) / 2) * Math.cos((u - 4) * 1.3);
};

export function render(t) {
  const shot = t < S2 ? 1 : t < S3 ? 2 : t < TOUCH ? 3 : 4;
  put(s1, { o: shot === 1 ? 1 : 0 });
  put(s2, { o: shot === 2 ? 1 : 0 });
  put(s3, { o: shot === 3 ? 1 : 0 });
  put(s4, { o: shot === 4 ? 1 : 0 });

  if (shot === 1) {
    s1pic.frame(t);
    put(s1pic.img, { x: -t * 14 }); // creep
    put(s1icon, { s: lerp(0.82, 1, snapEase(prog(t, 0, 7 * F))) });
    rise(s1name, t, [-0.12, -0.02]); // already rising on the first frame
    rise(s1tag, t, [at(1, "tool") - 2 * F, at(1, "tool"), at(1, "tool") + F, at(1, "tool") + 2 * F]);
    const b = slap(t, at(1, "AI"));
    put(s1badge, { o: b ? 1 : 0, s: b ?? 1, rz: -7 });
  }

  if (shot === 2) {
    s2pic.frame(t);
    put(s2pic.img, { y: -(t - S2) * 10 });
    const slaps = SLAPS();
    stickers.forEach((e, i) => {
      const s = slap(t, slaps[i]);
      // each new sticker knocks the pile under it
      const knock = slaps.slice(i + 1).reduce((y, a) => y + jolt(t, a + 4 * F, 7), 0);
      const [dx, dy, r] = PILE[i];
      put(e, { o: s ? 1 : 0, s: s ?? 1, x: dx, y: dy + knock, rz: r + (t - slaps[i]) * 0.8 });
    });
  }

  if (shot === 3) {
    s3pic.frame(t);
    put(s3pic.img, { x: -(t - S3) * 10 });
  }

  // "Check what's inside." rises on its words and leaves to the left as the skin peels
  const words = [at(1, "Check"), at(1, "what's") - 2 * F, at(1, "inside.") - 2 * F];
  rise(check[0], t, words.slice(0, 2));
  rise(check[1], t, words.slice(2));
  const out = inQuad(prog(t, 4.28, 4.28 + 8 * F));
  check.forEach((lk) => put(lk.el, { o: shot >= 3 && out < 1 ? 1 : 0, x: -out * 1000 }));

  if (shot === 4) {
    sk.pic.frame(t);
    others.forEach((o) => o.pic.frame(t));
    // camera: close on the skin's top-left corner, creeping; from H1 it pulls back until the row is at rest
    // (scale 1, where b2 takes it on), the skin's corner travelling from (880, 140) to its place in the row
    const pull = inOut(prog(t, H1, to));
    const k = t < H1 ? zoom(2.3, 2.24, prog(t, TOUCH, H1)) : zoom(2.24, 1, pull);
    const cx = lerp(880, 0, pull), cy = lerp(140, ROW.y, pull);
    put(world, { x: cx, y: cy - k * ROW.y + jolt(t, TOUCH, 6), s: k });

    // the badge pops off on the touch: lifts, turns, flies out of frame (up and right, clear of the line)
    const b = prog(t, TOUCH, TOUCH + 0.34);
    put(sk.badge, { o: b < 1 ? 1 : 0, x: (b ** 1.3) * 320, y: -(b ** 1.7) * 460, rz: -8 + b * 50, s: 1 + Math.sin(Math.PI * Math.min(1, b * 3)) * 0.14 });

    // the corner dog-ears, then (H1) the whole skin peels from the top-left past the bottom-right
    const ear = snapEase(prog(t, TOUCH + 0.08, H1));
    const go = prog(t, H1, to) ** 1.6; // pulled ever faster, until it is gone at the cut
    const g0 = [64 * ear, 52 * ear];
    const g1 = [BAND.w * 3.3, BAND.h * 2.5];
    peel([0, 0], go > 0 ? [lerp(g0[0], g1[0], go), lerp(g0[1], g1[1], go)] : g0);
  }
}
