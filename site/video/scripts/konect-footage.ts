// Prepares the Konect ad's stock footage from files already downloaded into video/footage/masters/ (see
// assets/konect/footage.json for each clip's page and licence; the files themselves are never committed).
// For each clip: trim, retime frame-for-frame to 30 fps, crop, grade, write JPEG frames to video/clips/<key>/f/;
// for green-screen devices also video/clips/<key>/a/ (what is in front of the screen, with alpha) and
// track.json (the screen's corners per frame). Writes video/clips/konect.json, the manifest the page reads.
//
//   bun video/scripts/konect-footage.ts [--only phone-reach,stretch]
//
// Needs Python with OpenCV and numpy (PYTHON, default ../.reanimate/venv/bin/python).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SITE } from "./serve";

const VIDEO = join(SITE, "video");
const PYTHON = process.env.PYTHON ?? join(SITE, "..", ".reanimate", "venv", "bin", "python");
const LOG: { clips: { key: string; file: string }[] } = JSON.parse(readFileSync(join(VIDEO, "assets", "konect", "footage.json"), "utf8"));

// in: source second the clip starts at; frames: output frames at 30 fps; step: keep every step-th source frame;
// crop: [x, y, w, h] in source pixels; size: output size (never larger than the crop); screens: green screens to track.
// levels: grade by input black/white, gamma and saturation instead of the automatic grade (see konect-plate.py);
// frost: a blurred copy of the crop (gaussian sigma in source px, then saturation times sat), shown at its own size.
// erase: polygons in source px, as they are on the clip's first frame (they follow the page), whose ink is painted out.
// fill, fillFrom (frost only): polygons in source px (static) painted flat, after the grade and before the blur, with
// the frame's median graded colour inside the rect fillFrom [x, y, w, h] (source px).
// mute (levels only): polygons in source px (static), each around the path of a phone's orange switch; on every frame
// the switch inside is found and its saturation multiplied by 0.2, nothing else changes (see konect-plate.py).
type Levels = { black: number; white: number; gamma: number; sat: number };
type Point = [number, number];
type Clip = {
  in: number;
  frames: number;
  step?: number;
  crop?: [number, number, number, number];
  size: [number, number];
  screens?: number;
  green?: number;
  levels?: Levels;
  frost?: { sigma: number; sat: number };
  erase?: Point[][];
  fill?: Point[][];
  fillFrom?: [number, number, number, number];
  mute?: Point[][];
};
// The strip of half-width hw along a -> b, as pieces about `piece` px long that overlap by 8 px: each piece is erased
// against its own paper level, so light falling off along the strip is not taken for ink.
function strip(a: Point, b: Point, hw: number, piece: number): Point[][] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const m = Math.ceil(len / piece);
  const at = (t: number, s: number): Point => [+(a[0] + ux * t - uy * s).toFixed(1), +(a[1] + uy * t + ux * s).toFixed(1)];
  return Array.from({ length: m }, (_, i) => {
    const t0 = (i * len) / m - 4, t1 = ((i + 1) * len) / m + 4;
    return [at(t0, -hw), at(t1, -hw), at(t1, hw), at(t0, hw)];
  });
}
const HD: [number, number, number, number] = [0, 0, 1920, 1080];
// the meeting table (mixkit 4809) and its frosted copy behind the glass and the sheet share one grade
const MEET: Levels = { black: 0.1, white: 0.95, gamma: 0.95, sat: 1.3 };
// round 4 (prep-r4.md). Frame ranges are source frames n; in = n0 / source fps, so frame k of a clip is source n0 + k·step.
const FROST_A: Point[] = [[946, 0], [1205, 0], [1205, 130], [1335, 130], [1335, 600], [1265, 600], [1265, 790], [1130, 790], [1130, 964], [946, 964]];
const FROST_B: Point[] = [[1230, 430], [1535, 430], [1535, 660], [1230, 660]];
// 3876's orange switch: the path it takes over r4-thumb (n94-n241) and r4-tap (n0-n93), found on every frame, grown by
// 40 source px (round4/prep/mutepath.py -> mute-regions.json)
const MUTE_THUMB: Point[] = [[652, 600], [649, 615], [649, 642], [652, 669], [657, 693], [666, 711], [679, 724], [692, 731], [819, 784], [834, 787], [861, 788], [928, 788], [940, 786], [953, 780], [991, 754], [1000, 745], [1005, 736], [1008, 721], [1008, 691], [1006, 679], [1000, 667], [992, 659], [981, 653], [728, 576], [689, 575], [677, 577], [665, 583], [657, 591]];
const MUTE_TAP: Point[] = [[913, 606], [899, 620], [895, 628], [892, 640], [884, 697], [885, 724], [892, 740], [901, 749], [915, 757], [946, 764], [989, 763], [1002, 759], [1023, 748], [1033, 737], [1039, 724], [1041, 712], [1040, 687], [1030, 655], [1024, 644], [996, 614], [978, 603], [963, 600], [934, 600], [922, 602]];
const CLIPS: Record<string, Clip> = {
  "phone-reach": { in: 6.3, frames: 108, size: [1920, 1080], screens: 1 },
  sales: { in: 1.0, frames: 180, size: [1920, 1080] }, // also the close-up's picture, so full size
  support: { in: 1.0, frames: 180, size: [960, 540] },
  hr: { in: 2.0, frames: 180, size: [960, 540] },
  finance: { in: 0.5, frames: 180, size: [960, 540] },
  ops: { in: 5.2, frames: 180, size: [960, 540] },
  bills: { in: 1.0, frames: 180, crop: [240, 0, 1440, 1080], size: [960, 720] },
  couple: { in: 0.3, frames: 90, size: [960, 540], screens: 2 },
  studio: { in: 19.0, frames: 90, crop: [240, 100, 1280, 720], size: [960, 540] }, // seated at her desk at night, from behind
  stretch: { in: 0.0, frames: 75, size: [1920, 1080], screens: 1 },
  laptops: { in: 0.5, frames: 90, size: [960, 540] },
  mouse: { in: 2.0, frames: 60, step: 2, size: [960, 540] },
  "open-office": { in: 2.0, frames: 90, size: [960, 540] },
  "busy-office": { in: 1.0, frames: 90, size: [960, 540] },
  "laptop-plate": { in: 8.0, frames: 230, size: [1200, 675], screens: 1 }, // 25.21 to past 32.47 in beat 5
  "phone-hold": { in: 0.0, frames: 174, crop: [1300, 0, 1600, 2160], size: [900, 1215], screens: 1 },
  "phone-thumb": { in: 0.0, frames: 252, size: [1920, 1080], screens: 1 },
  "typing-a": { in: 1.0, frames: 60, size: [960, 540] },
  "typing-b": { in: 2.0, frames: 60, size: [960, 540] },
  whiteboard: { in: 1.0, frames: 60, size: [960, 540] },
  keyboard: { in: 1.0, frames: 180, size: [960, 540] },
  // round 3. r3-meet and r3-frost start at n236 and r3-frost frame k is r3-meet frame k; r3-frost is the rect
  // x 1030-2150, y 40-880 of the table, which the glass and then the sheet always cover. The skins are shown at 0.961.
  // r3-ad: the contract's footer line ("... Fannie Mae HOMESTYLE MODEL DOCUMENT", fitted to its ink at -38.6 degrees) and
  // the form note after it ("Form 3734 11/01 (page 6 of 7 pages)") are painted out; no hand, pen or shadow comes
  // within 27 px of either polygon over the 40 frames
  "r3-ad": {
    in: 2.002,
    frames: 40,
    crop: [320, 0, 2480, 2160],
    size: [1302, 1134],
    levels: { black: 0.03, white: 0.92, gamma: 1.0, sat: 1.0 },
    erase: [...strip([947.9, 1385.3], [1737.4, 755.4], 22, 80), [[1731.3, 739.8], [1875.9, 624.4], [1907.1, 663.5], [1762.5, 778.9]]],
  },
  "r3-meet": { in: 7.8745, frames: 156, crop: [1030, 0, 2080, 1140], size: [2080, 1140], levels: MEET }, // n236-n391, 1:1 at 29.97 fps
  "r3-frost": { in: 7.8745, frames: 156, crop: [1030, 40, 1120, 840], size: [1120, 840], levels: MEET, frost: { sigma: 28, sat: 0.65 } },
  "r3-support": { in: 3.6, frames: 24, crop: [1000, 0, 920, 690], size: [916, 687], levels: { black: 0.05, white: 0.78, gamma: 1.29, sat: 1.25 } },
  "r3-hr": { in: 6.215, frames: 24, crop: [180, 100, 1100, 825], size: [916, 687], levels: { black: 0.088, white: 0.664, gamma: 1.04, sat: 0.74 } },
  "r3-finance": { in: 4.004, frames: 24, crop: [1700, 300, 1760, 1320], size: [916, 687], levels: { black: 0.1, white: 0.96, gamma: 0.82, sat: 1.0 } },
  "r3-ops": { in: 6.006, frames: 24, crop: [0, 520, 1080, 810], size: [916, 687], levels: { black: 0.19, white: 0.64, gamma: 1.06, sat: 0.8 } },
  // beats 1-2 (b12): the frosted glass and sheet, and S6's frosted chat card; frame k is r3-meet frame k (n236-n391)
  "r4-frost": { in: 7.8745, frames: 156, crop: [1030, 40, 1120, 840], size: [1120, 840], levels: MEET, frost: { sigma: 16, sat: 1.05 }, fill: [FROST_A, FROST_B], fillFrom: [1670, 60, 360, 140] },
  "r4-card6": { in: 7.8745, frames: 156, crop: [1480, 150, 880, 660], size: [880, 660], levels: MEET, frost: { sigma: 16, sat: 1.05 } },
  // beat 3: the full-height panel beside the bill (n20-n71)
  "r4-b3-keys": { in: 20 / 23.976, frames: 52, crop: [520, 0, 680, 1080], size: [680, 1080], levels: { black: 0.02, white: 1.0, gamma: 0.95, sat: 1.05 } },
  // beat 4: S3 front tile (n112-n137) and the S3 back / S5 tiles (n29-n171, every 2nd frame; prep-r4.md 6.6 moved it 2 source frames)
  "r4-hunt": { in: 4.48, frames: 26, crop: [380, 40, 1240, 1040], size: [620, 520], levels: { black: 0.1, white: 0.61, gamma: 0.95, sat: 1.12 } },
  "r4-click": { in: 0.58, frames: 72, step: 2, crop: [260, 0, 982, 1080], size: [600, 660], levels: { black: 0.04, white: 0.775, gamma: 1.0, sat: 0.85 } },
  // beats 5-6: master 3876 split three ways, no frame twice: tap n0-n93, thumb n94-n241, type n242-n281
  "r4-thumb": { in: 94 / 23.976, frames: 148, crop: [534, 240, 1386, 800], size: [1040, 600], levels: { black: 0.12, white: 0.79, gamma: 0.95, sat: 1.1 }, mute: [MUTE_THUMB] },
  "r4-type": { in: 242 / 23.976, frames: 40, crop: [900, 60, 666, 1000], size: [600, 900], levels: { black: 0.12, white: 0.88, gamma: 0.9, sat: 1.05 } }, // the switch is not in view
  "r4-tap": { in: 0, frames: 94, crop: [700, 60, 666, 1000], size: [600, 900], levels: { black: 0.1, white: 0.92, gamma: 0.95, sat: 1.05 }, mute: [MUTE_TAP] },
  "r4-build": { in: 222 / 25, frames: 125, crop: [1260, 90, 660, 990], size: [560, 840], levels: { black: 0.05, white: 0.8, gamma: 1.25, sat: 1.0 } },
  // beat 7: the seven plan cards (520x694, drawn at 480x640 card px) and the team window
  "r4-sub-support": { in: 2.0, frames: 154, crop: [200, 0, 810, 1080], size: [520, 694], levels: { black: 0.03, white: 0.92, gamma: 0.9, sat: 1.05 } },
  "r4-sub-notes": { in: 60 / 23.976, frames: 152, crop: [600, 0, 810, 1080], size: [520, 694], levels: { black: 0.21, white: 0.6, gamma: 1.0, sat: 0.95 } },
  "r4-sub-sales": { in: 1.0, frames: 148, crop: [860, 0, 810, 1080], size: [520, 694], levels: { black: 0.04, white: 0.765, gamma: 1.0, sat: 0.75 } },
  "r4-sub-research": { in: 60 / 23.976, frames: 144, crop: [570, 0, 810, 1080], size: [520, 694], levels: { black: 0.01, white: 0.67, gamma: 1.05, sat: 1.05 } },
  // r4-sub-auto: a neutral grade (not dimmed); the source's vivid capsules and high-key highlights are its own colour
  "r4-sub-auto": { in: 0, frames: 139, crop: [1500, 200, 1200, 1600], size: [520, 694], levels: { black: 0.02, white: 1.0, gamma: 1.0, sat: 1.0 } },
  "r4-sub-sheet": { in: 5.0, frames: 135, crop: [1700, 100, 1500, 2000], size: [520, 694], levels: { black: 0.0, white: 0.88, gamma: 1.0, sat: 1.05 } },
  "r4-sub-write": { in: 48 / 23.976, frames: 131, crop: [520, 0, 810, 1080], size: [520, 694], levels: { black: 0.08, white: 0.64, gamma: 1.0, sat: 1.05 } },
  "r4-team": { in: 7.8745, frames: 82, crop: [1340, 990, 1080, 720], size: [660, 440], levels: { black: 0.01, white: 0.955, gamma: 1.0, sat: 1.05 } },
};

const args = process.argv.slice(2);
const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : Object.keys(CLIPS);
const manifestPath = join(VIDEO, "clips", "konect.json");
const manifest: Record<string, unknown> = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
const tmp = mkdtempSync(join(tmpdir(), "konect-footage-"));

for (const key of only) {
  const c = CLIPS[key];
  const entry = LOG.clips.find((x) => x.key === key);
  if (!c || !entry) throw new Error(`unknown clip ${key}`);
  const file = join(VIDEO, "footage", "masters", entry.file);
  if (!existsSync(file)) throw new Error(`${key}: download ${entry.file} into video/footage/masters/ first (page in footage.json)`);
  const out = join(VIDEO, "clips", key);
  rmSync(out, { recursive: true, force: true });
  // levels, frost, erase, fill, fillFrom and mute are left out of the job when unset (JSON.stringify drops undefined)
  const job = { file, out, in: c.in, step: c.step ?? 1, crop: c.crop ?? HD, size: c.size, frames: c.frames, screens: c.screens ?? 0, green: c.green ?? 40, levels: c.levels, frost: c.frost, erase: c.erase, fill: c.fill, fillFrom: c.fillFrom, mute: c.mute };
  writeFileSync(join(tmp, "job.json"), JSON.stringify(job));
  // -I: isolated mode, so nothing near the footage or in the environment can change what Python imports
  const r = spawnSync(PYTHON, ["-I", join(VIDEO, "scripts", "konect-plate.py"), join(tmp, "job.json")], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${key}: ${r.stderr.slice(-1200)}`);
  const report = JSON.parse(r.stdout.trim().split("\n").pop()!);
  manifest[key] = { frames: c.frames, fps: 30, size: c.size, screens: c.screens ?? 0 };
  const erased = report.erase ? `, erase ${report.erase.polygons} polygons (page followed by ${report.erase.tracked} points, >= ${report.erase.fewestInliers} inliers)` : "";
  const mute = report.mute ? `, mute ${report.mute.polygons} polygon(s) (switch found on ${report.mute.framesFound}/${c.frames} frames, ${report.mute.pxMin}-${report.mute.pxMax} px)` : "";
  console.log(`${key}: ${c.frames} frames ${c.size.join("x")}${report.screens ? `, screen track ${JSON.stringify(report.screens)}` : ""}${erased}${mute}`);
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
console.log(`wrote ${manifestPath}`);
