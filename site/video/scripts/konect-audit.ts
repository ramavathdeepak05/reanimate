// The Konect ad's page audit: draws every frame of konect.html?render in headless Chromium (no screenshots) and
// reads from the page what the pixel scorecard (konect-check.ts) cannot:
//   - footage share: on a grid of points, what is painted on top there: a clip image (footage), a clip image under a
//     translucent veil or a blurred "frost" clip (frosted footage), or something else. Text and thin strokes are
//     ignored, so a line of type over a picture does not count as covering it;
//   - every clip image's displayed scale against its prepared size (the rule: never above 100%), and which clip
//     frame it shows on each film frame (the same clip frame on two film frames running is a repeat);
//   - the first film frame on which each word of display type (kit lockup: .k-type .k-w > span) is visible.
//
//   bun video/scripts/konect-audit.ts [--from 0 --to 65] [--query scenes=b3,b4] [--cut short45] [--grid 40] [--json out.json]
// --cut: audit a shorter cut (src/konect/cuts.js): the page is opened with ?cut=<name>, the end is the cut's own, and
//        the per-beat table uses the cut's frames.
//
// It needs the prepared clips' manifest (video/clips/konect.json) but loads no clip frame to completion: frames are
// drawn without waiting for images to decode, so a whole-film pass takes about a minute.
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { SITE, serve } from "./serve";
import { CUTS, compile } from "../src/konect/cuts.js";

const { values: a } = parseArgs({
  options: { from: { type: "string", default: "0" }, to: { type: "string" }, query: { type: "string" }, cut: { type: "string" }, grid: { type: "string", default: "40" }, json: { type: "string" }, port: { type: "string", default: "4796" } },
});
const FPS = 30;
if (a.cut && !CUTS[a.cut]) throw new Error(`cut: one of ${Object.keys(CUTS).join(", ")}`);
const cut = a.cut ? compile(CUTS[a.cut]) : null;
const END = cut ? cut.map.length : 1950;
const first = Math.round(Number(a.from) * FPS), last = a.to ? Math.round(Number(a.to) * FPS) : END; // [first, last)
if (cut) a.query = `cut=${a.cut}${a.query ? `&${a.query}` : ""}`;
const manifest: Record<string, { size: [number, number]; frames: number }> = JSON.parse(readFileSync(join(SITE, "video", "clips", "konect.json"), "utf8"));
// the beats' first frames (spec: a scene is drawn while from <= t < to), for the per-beat table
const BEATS: [string, number][] = ([["b1", 0], ["b2", 148], ["b3", 277], ["b4", 483], ["b5", 757], ["b6", 963], ["b7", 1305], ["b8", 1580], ["b9", 1785], ["end", 1950]] as [string, number][]).map(([n, f]) => [n, cut ? Math.min(END, cut.outOf(f)) : f]);

const server = await serve(Number(a.port));
const browser = await chromium.launch({ args: ["--font-render-hinting=none"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`http://localhost:${a.port}/video/konect.html?render${a.query ? `&${a.query}` : ""}`, { waitUntil: "load" });
await page.waitForFunction(() => (window as unknown as { __video?: unknown }).__video, null, { timeout: 60_000 });
await page.addStyleTag({ content: "* { pointer-events: auto !important; }" }); // so nothing is skipped by the hit test

type Frame = { raw: number; frost: number; n: number; clips: [string, number, number, number, boolean][] };
/** In the page: draw frame f and read it. Clips: [id, clip frame, shown width, shown height, blurred] of every
 *  visible clip image. */
const audit = (arg: { f: number; grid: number }) => {
  const w = window as unknown as { __video: { seek(t: number): Promise<void> }; __ids?: WeakMap<Element, string | Record<string, string>>; __n?: number; __seen?: Map<Element, number> };
  void w.__video.seek(arg.f / 30); // draws synchronously; the image decodes it then waits for are not needed here
  const ids = (w.__ids ??= new WeakMap());
  const seen = (w.__seen ??= new Map());
  const vis = (e: Element) => (e as Element & { checkVisibility(o: object): boolean }).checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true });
  // what an element paints over its box: solid, a translucent veil, footage, frosted footage, or nothing
  const kind = new Map<Element, string>();
  const bg = (e: Element) => {
    const s = getComputedStyle(e);
    if (s.backgroundImage !== "none") return "solid";
    const m = s.backgroundColor.match(/[\d.]+/g) ?? [];
    const alpha = /^rgba|\/|color\(/.test(s.backgroundColor) ? Number(m[3] ?? 1) : s.backgroundColor === "transparent" ? 0 : 1;
    return alpha >= 0.9 ? "solid" : alpha > 0.02 ? "veil" : "clear";
  };
  /** The clip an image shows: clipImg's data-slug, or the slug in its source (kit clipWindow sets only the source). */
  const slugOf = (img: HTMLImageElement) => img.dataset.slug ?? (img.getAttribute("src") ?? "").match(/clips\/([^/]+)\//)?.[1] ?? null;
  /** Inside a wrapper with a blur filter: a frosted backdrop made from the picture, not the picture itself. */
  const blurred = (e: Element) => {
    for (let p: Element | null = e; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).filter.includes("blur")) return true;
    return false;
  };
  const classify = (e: Element) => {
    let c = kind.get(e);
    if (c) return c;
    const tag = e.tagName.toLowerCase();
    const slug = tag === "img" ? slugOf(e as HTMLImageElement) : null;
    if (tag === "img") c = slug ? (/frost|card6/.test(slug) || blurred(e) ? "frost" : "footage") : "solid";
    else if (e instanceof SVGElement) c = tag === "svg" ? bg(e) : "solid"; // shapes are hit only where they paint
    else c = bg(e);
    kind.set(e, c);
    return c;
  };
  const out = { raw: 0, frost: 0, n: 0, clips: [] as [string, number, number, number, boolean][] };
  for (let y = arg.grid / 2; y < 1080; y += arg.grid)
    for (let x = arg.grid / 2; x < 1920; x += arg.grid) {
      out.n++;
      let veiled = false;
      for (const e of document.elementsFromPoint(x, y)) {
        const c = classify(e);
        if (c === "clear") continue;
        if (c === "veil") {
          veiled = true;
          continue;
        }
        if (c === "footage") veiled ? out.frost++ : out.raw++;
        else if (c === "frost") out.frost++;
        break;
      }
    }
  for (const img of document.querySelectorAll<HTMLImageElement>("img")) {
    const slug = slugOf(img);
    if (!slug || !vis(img)) continue;
    // one id per image element and clip: a window that shows several clips in turn is several rows
    const key = `${slug}`;
    const known = (ids.get(img) ?? {}) as Record<string, string>;
    if (!known[key]) {
      known[key] = `${img.closest("section")?.className.replace("scene scene--", "") ?? "?"}:${slug}:${(w.__n = (w.__n ?? 0) + 1)}`;
      ids.set(img, known as unknown as string);
    }
    const id = known[key];
    let sx = 1, sy = 1;
    for (let e: Element | null = img; e && e !== document.body; e = e.parentElement) {
      const t = getComputedStyle(e).transform;
      if (t && t !== "none") {
        const m = new DOMMatrix(t);
        sx *= Math.hypot(m.a, m.b);
        sy *= Math.hypot(m.c, m.d);
      }
    }
    const k = Number((img.getAttribute("src") ?? "").match(/(\d+)\.\w+$/)?.[1] ?? 0) - 1;
    out.clips.push([id, k, img.offsetWidth * sx, img.offsetHeight * sy, blurred(img)]);
  }
  for (const s of document.querySelectorAll(".k-type .k-w > span")) if (!seen.has(s) && vis(s)) seen.set(s, arg.f);
  return out;
};

const frames: Frame[] = [];
for (let f = first; f < last; f++) frames.push(await page.evaluate(audit, { f, grid: Number(a.grid) }));
const words = await page.evaluate(() => {
  const w = window as unknown as { __seen?: Map<Element, number> };
  return [...(w.__seen ?? [])].map(([e, f]) => ({ scene: e.closest("section")?.className.replace("scene scene--", "") ?? "?", line: e.closest(".k-type")?.textContent ?? "", word: e.textContent ?? "", first: f }));
});
await browser.close();
server.closeAllConnections();
server.close();

// ---------- the report ----------
const pct = (n: number, d: number) => `${((100 * n) / Math.max(1, d)).toFixed(1)}%`;
const share = frames.map((fr) => ({ raw: fr.raw / fr.n, all: (fr.raw + fr.frost) / fr.n }));
const count = (p: (s: { raw: number; all: number }) => boolean, lo = first, hi = last) => share.filter((s, i) => i + first >= lo && i + first < hi && p(s)).length;
const total = frames.length;
console.log(`konect-audit: frames f${first}–f${last - 1} (${total}), grid ${a.grid} px, ${errors.length} page errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
console.log(`footage over 10% of the frame: ${count((s) => s.raw > 0.1)} frames (${pct(count((s) => s.raw > 0.1), total)}); counting frosted footage ${count((s) => s.all > 0.1)} (${pct(count((s) => s.all > 0.1), total)})`);
console.log(`footage over 50% of the frame: ${count((s) => s.raw > 0.5)} frames (${pct(count((s) => s.raw > 0.5), total)}); counting frosted footage ${count((s) => s.all > 0.5)} (${pct(count((s) => s.all > 0.5), total)})`);
console.log("per beat: frames | raw >10% | raw >50% | with frost >10% | with frost >50%");
for (let i = 0; i + 1 < BEATS.length; i++) {
  const [name, lo] = BEATS[i], hi = BEATS[i + 1][1];
  if (hi <= first || lo >= last) continue;
  const n = Math.min(hi, last) - Math.max(lo, first);
  console.log(`  ${name}: ${n} | ${count((s) => s.raw > 0.1, lo, hi)} | ${count((s) => s.raw > 0.5, lo, hi)} | ${count((s) => s.all > 0.1, lo, hi)} | ${count((s) => s.all > 0.5, lo, hi)}`);
}
// the longest stretch with no footage on screen (under 1% of the frame, frosted counted)
let run = 0, best = [0, 0];
share.forEach((s, i) => {
  run = s.all < 0.01 ? run + 1 : 0;
  if (run > best[0]) best = [run, i + first - run + 1];
});
console.log(`longest stretch without footage: ${best[0]} frames (${(best[0] / FPS).toFixed(1)} s) from f${best[1]}`);

// clips: the largest displayed scale against the prepared size, and repeated clip frames
type Clip = { slug: string; max: number; from: number; to: number; frost: boolean; repeats: [number, number][]; prev?: [number, number] };
const clips = new Map<string, Clip>();
frames.forEach((fr, i) => {
  const f = i + first;
  for (const [id, k, w, h, blurred] of fr.clips) {
    const slug = id.split(":")[1];
    const size = manifest[slug]?.size ?? [w, h];
    // frosted backdrops (the blurred clips, and blurred copies of a picture under a veil) are exempt from the scale rule
    const c = clips.get(id) ?? { slug, max: 0, from: f, to: f, frost: blurred || /frost|card6/.test(slug), repeats: [] };
    c.max = Math.max(c.max, w / size[0], h / size[1]);
    if (c.prev && c.prev[0] === f - 1 && c.prev[1] === k) c.repeats.push([f, k]);
    c.prev = [f, k];
    c.to = f;
    clips.set(id, c);
  }
});
console.log("clip images: id | film frames | largest scale | repeated clip frames");
const over: string[] = [];
for (const [id, c] of clips) {
  const still = (manifest[c.slug]?.frames ?? 2) < 2;
  const rep = still || !c.repeats.length ? "" : ` | ${c.repeats.length} repeats: f${c.repeats[0][0]}${c.repeats.length > 1 ? `…f${c.repeats[c.repeats.length - 1][0]}` : ""}`;
  console.log(`  ${id} | f${c.from}–f${c.to} | ${c.max.toFixed(4)}${c.frost ? " (frosted backdrop)" : c.max > 1.0005 ? "  OVER 100%" : ""}${rep}`);
  if (c.max > 1.0005 && !c.frost) over.push(id);
}
console.log(over.length ? `FAIL: ${over.length} clip images shown above 100%: ${over.join(", ")}` : "pass: no clip image is shown above 100% of its prepared size");
console.log("display words: scene | first visible frame | word | line");
for (const w of words.sort((x, y) => x.first - y.first)) console.log(`  ${w.scene} | f${w.first} | ${w.word} | ${w.line}`);
if (a.json) writeFileSync(a.json, JSON.stringify({ first, last, grid: Number(a.grid), share, clips: [...clips].map(([id, c]) => ({ id, ...c, prev: undefined })), words, errors }));
