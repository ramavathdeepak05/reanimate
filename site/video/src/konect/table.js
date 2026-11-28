// The sales team's table, filmed from directly above (Mixkit 4809, prepared as r3-meet), as a world in the plate's
// own source pixels under a camera: screen = (world - O) * k, with k never above 1, so the footage is never shown
// above 100%. On the table lie Sales AI's frosted pane and, under it, the plain frosted sheet with the bare chat.
// Faces: the plate is only ever seen at x >= 1100 and y <= 1125, and the pane or the sheet always covers
// x 1030-2150, y 40-880 (where the women's profiles are), so no face is shown.
import { clipImg, setSrc, setStyle } from "../lib.js";
import { box } from "./kit.js";
import { badge2, clipFrame, salesGlass, sheet } from "./ui.js";

export const PLATE = { x: 1030, y: 0, w: 2080, h: 1140 };
export const GLASS = { x: 1030, y: 40, w: 1120, h: 840 };
export const O = [1100, 0];
/** round 4, S6: the table framed 260 px further right, so the top-left woman (source x <= 1320) is out of frame. */
export const O6 = [1360, 0];
/** The badge on the pane's header row, in world px. */
export const BADGE = { x: GLASS.x + 796, y: GLASS.y + 22 };

export function table(root, { glass = true, chat = true, sheet: withSheet = true } = {}) {
  const world = box(root, "k3-world", 0, 0);
  const plate = clipImg(world, "r3-meet", PLATE.w, PLATE.h, "k3-plate");
  plate.style.left = `${PLATE.x}px`;
  plate.style.top = `${PLATE.y}px`;
  const sh = withSheet ? sheet(world, { x: GLASS.x, y: GLASS.y, chat }) : null;
  const gl = glass ? salesGlass(world, { x: GLASS.x, y: GLASS.y }) : null;
  const layer = box(world, "k3-world", 0, 0); // the peel's flaps lie above the pane
  const badge = glass ? badge2(world, "glass", { x: BADGE.x, y: BADGE.y }) : null;
  return {
    world, plate, sheet: sh, glass: gl, layer, badge,
    /** k: scale; [ox, oy]: the world point at the screen's top-left */
    camera(k, ox = O[0], oy = O[1]) {
      setStyle(world, "transform", `scale(${k.toFixed(5)}) translate(${-ox}px, ${-oy}px)`);
    },
    /** i: index into r3-meet (and r3-frost, the same source frames blurred) */
    frame(i) {
      setSrc(plate, clipFrame("r3-meet", i));
      const f = clipFrame("r4-frost", i);
      if (sh) setSrc(sh.frost, f);
      if (gl) setSrc(gl.frost, f);
    },
  };
}
