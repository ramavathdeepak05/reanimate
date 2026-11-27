// 0 – 5.6 s. "That AI tool you pay for every month? Check what's inside." / "It's one of the same three AI
// models." A slick made-up product, Sales AI, on a filmed phone under a real thumb. The hand lifts away and
// reaches back for the screen's edge; on the touch we cut to the product's corner, large: the AI-POWERED badge
// pops off, the corner lifts, and the whole product peels away. Underneath is a plain chat with no logo.
import { lerp, prog, put } from "../lib.js";
import { C, F, SIZES, device, field, inOut, jolt, lockup, peeler, rise, snapEase, zoom } from "./kit.js";
import { at } from "./cues.js";
import { H1 } from "./shots.js";
import { WRAPPERS, plainChat, wrapper } from "./ui.js";

export const name = "b1";
export const from = 0;
export const to = 5.62;

const TOUCH = 2.97; // the real fingertip reaches the screen's edge (clip frame 89)
const MAC = { w: 1500, h: 2100, x: -440, y: 150 }; // the product, large, for the macro
let dev, phoneApp, macro, macroPic, world, face, set, badge, check, same;

export function init(root) {
  field(root, C.ink);
  // the filmed phone; its screen is the Sales AI app
  dev = device(root, "phone-reach", { w: 1920, h: 1080, radius: 0, size: SIZES["phone-reach"], sw: 750, sh: 1334 });
  phoneApp = wrapper(dev.screen, WRAPPERS[0], { w: 750, h: 1334, sizes: SIZES });
  phoneApp.el.querySelector(".k-wrapper").style.borderRadius = "0";
  phoneApp.el.querySelector(".k-wrapper").style.borderWidth = "0";

  // the macro: the product large, the plain chat beneath it, inside a world the camera pulls back from
  macro = field(root, C.ink);
  world = macro.appendChild(document.createElement("div"));
  world.className = "k-world";
  world.style.position = "absolute";
  world.style.transformOrigin = "0 0";
  plainChat(world, { x: MAC.x, y: MAC.y, w: MAC.w, h: MAC.h });
  const p = wrapper(world, WRAPPERS[0], { x: MAC.x, y: MAC.y, w: MAC.w, h: MAC.h, sizes: SIZES });
  face = p.face;
  badge = p.badge;
  macroPic = p.pic;
  set = peeler(face, MAC.w, MAC.h);

  check = lockup(root, "Check what's inside.", { size: 88, color: C.paper, x: 1110, y: 476 });
  same = lockup(root, "Same AI.", { size: 88, color: C.paper, x: 960, y: 96, align: "center" });
}

export function render(t) {
  // ---- the filmed phone, 0 to the touch ----
  const onPlate = t < TOUCH;
  put(dev.el, { o: onPlate ? 1 : 0 });
  if (onPlate) {
    dev.frame(t);
    phoneApp.pic.frame(t);
  }

  // ---- the macro, from the touch ----
  put(macro, { o: onPlate ? 0 : 1 });
  if (!onPlate) {
    macroPic.frame(t);
    // camera: holds close on the corner, then pulls back as the product peels (exponential, even-looking)
    // close on the corner until the peel starts; at H1 a cut to a medium framing, which then keeps pulling
    // back (exponential, so the zoom looks even) until the whole sticker is in view
    const pull = t < H1 ? 0 : inOut(prog(t, H1, 5.45));
    const s = t < H1 ? 1 : zoom(0.6, 0.34, pull);
    // the world point the camera holds (the product's top-right corner, then its middle) and where on screen
    const fw = t < H1 ? [MAC.x + MAC.w, MAC.y] : [lerp(MAC.x + MAC.w * 0.7, MAC.x + MAC.w / 2, pull), lerp(MAC.y + MAC.h * 0.32, MAC.y + MAC.h / 2, pull)];
    // held left of x 1030 while the line beside it is still up, so the two never overlap
    const sa = t < H1 ? [1010, 150] : [lerp(760, 960, pull), lerp(420, 600, pull)];
    put(world, { x: sa[0] - fw[0] * s, y: sa[1] - fw[1] * s, s });

    // the AI-POWERED badge pops off on the touch: lifts, turns, flies out of frame
    const b = prog(t, TOUCH, TOUCH + 0.32);
    put(badge, { o: b < 1 ? 1 : 0, x: b ** 2 * 900, y: -(b ** 1.6) * 520, rz: b * 38, s: 1 + Math.sin(Math.PI * Math.min(1, b * 3)) * 0.12 });

    // the corner dog-ears, then the whole product peels from the top-right past the bottom-left
    const W = MAC.w, H = MAC.h;
    const ear = snapEase(prog(t, TOUCH + 0.24, H1));
    const pullP = inOut(prog(t, H1, 5.35));
    const g0 = [W - 150 * ear, 150 * ear];
    const g1 = [-1.7 * W, 2.4 * H]; // far enough that the lifted part has left the frame
    set([W, 0], pullP > 0 ? [lerp(g0[0], g1[0], pullP), lerp(g0[1], g1[1], pullP)] : g0);
    // the world jolts when the badge comes off
    put(macro, { y: jolt(t, TOUCH, 7) });
  }

  // ---- type ----
  rise(check, t, [at(1, "Check"), at(1, "what's") - 2 * F, at(1, "inside.") - 2 * F]);
  // "Check what’s inside." slides away to the right, off frame, as the peel takes over
  put(check.el, { o: t < 4.6 ? 1 : 0, x: Math.max(0, t - 4.25) ** 2 * 900 });
  rise(same, t, [at(2, "same"), 99]);
  put(same.el, { o: t >= at(2, "same") - 0.1 ? 1 : 0 });
}
