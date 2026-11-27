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
type Clip = { in: number; frames: number; step?: number; crop?: [number, number, number, number]; size: [number, number]; screens?: number; green?: number };
const HD: [number, number, number, number] = [0, 0, 1920, 1080];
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
  const job = { file, out, in: c.in, step: c.step ?? 1, crop: c.crop ?? HD, size: c.size, frames: c.frames, screens: c.screens ?? 0, green: c.green ?? 40 };
  writeFileSync(join(tmp, "job.json"), JSON.stringify(job));
  const r = spawnSync(PYTHON, [join(VIDEO, "scripts", "konect-plate.py"), join(tmp, "job.json")], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${key}: ${r.stderr.slice(-1200)}`);
  const report = JSON.parse(r.stdout.trim().split("\n").pop()!);
  manifest[key] = { frames: c.frames, fps: 30, size: c.size, screens: c.screens ?? 0 };
  console.log(`${key}: ${c.frames} frames ${c.size.join("x")}${report.screens ? `, screen track ${JSON.stringify(report.screens)}` : ""}`);
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
console.log(`wrote ${manifestPath}`);
