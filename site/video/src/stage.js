// The stage every video page shares: a 1920x1080 frame drawn from the time alone. `start` mounts the
// scenes and puts `window.__video` on the page for scripts/render.ts; without ?render it adds a player:
// space plays and pauses, ←/→ step a frame (shift: a second), ?t=12.5 starts there.
import { FPS, H, W, setManifest, settleImages, show } from "./lib.js";

/**
 * scenes: modules with `name`, `from`, `to`, `init(root)`, `render(t)` and optionally `shift`, a delay that
 * lets a scene keep its own clock. fonts: font shorthands to load before anything is measured. clips: false
 * for a page that shows no recorded clips, or the path of its own clip manifest. fps: the page's frame rate
 * (default 60). remap: for a shorter cut of the same scenes, the source frame each output frame shows (an array);
 * `duration` is then the cut's own length, and every time given to the page is a time in the cut.
 */
export async function start({ scenes, duration, fonts, clips = true, fps = FPS, remap = null }) {
  const roots = new Map();
  const stage = document.getElementById("stage");

  const drawAt = (t) => {
    for (const s of scenes) {
      const lt = t - (s.shift ?? 0);
      const on = lt >= s.from && lt < s.to;
      show(roots.get(s), on);
      if (on) s.render(lt);
    }
  };
  // the source frame for a time in the cut: each output frame holds for its own 1/fps (the last one to the end).
  // The 1/1000 of a frame absorbs times written with a few decimals (render.ts --stills 3.933333 is frame 118)
  const src = remap && ((t) => remap[Math.min(remap.length - 1, Math.max(0, Math.floor(t * fps + 1e-3)))]);
  const draw = remap ? (t) => drawAt(src(t) / fps) : drawAt;

  await Promise.all(fonts.map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  if (clips) setManifest(await (await fetch(typeof clips === "string" ? clips : "clips/manifest.json")).json());
  for (const s of scenes) {
    const root = document.createElement("section");
    root.className = `scene scene--${s.name}`;
    stage.append(root);
    roots.set(s, root);
    s.init(root);
  }
  window.__video = {
    duration,
    fps,
    size: [W, H],
    remap,
    async seek(t) {
      draw(t);
      await settleImages();
    },
  };
  if (document.documentElement.hasAttribute("data-render")) draw(0);
  else player(stage, draw, duration, fps, src);
}

function player(stage, draw, duration, fps, src) {
  const scrub = document.getElementById("scrub");
  const time = document.getElementById("time");
  const play = document.getElementById("play");
  const viewport = document.getElementById("viewport");
  let t = Number(new URLSearchParams(location.search).get("t") || 0);
  scrub.max = String(duration);

  const fit = () => {
    const k = Math.min(innerWidth / W, (innerHeight - 56) / H);
    stage.style.transform = `scale(${k})`;
    viewport.style.width = `${W * k}px`;
    viewport.style.height = `${H * k}px`;
  };
  fit();
  addEventListener("resize", fit);

  const paint = () => {
    draw(t);
    scrub.value = String(t);
    time.textContent = src ? `${t.toFixed(2)} · f${src(t)}` : t.toFixed(2);
  };
  // playing: the video time runs with the wall clock from the moment play was pressed (or the last seek)
  let playing = false, wall0 = 0, t0 = 0;
  const loop = (now) => {
    if (!playing) return;
    t = Math.min(duration, t0 + (now - wall0) / 1000);
    if (t >= duration) playing = false;
    play.textContent = playing ? "Pause" : "Play";
    paint();
    requestAnimationFrame(loop);
  };
  const toggle = () => {
    playing = !playing;
    if (playing) {
      if (t >= duration - 0.05) t = 0;
      wall0 = performance.now();
      t0 = t;
      requestAnimationFrame(loop);
    }
    play.textContent = playing ? "Pause" : "Play";
    paint();
  };
  const seek = (to) => {
    t = Math.min(duration, Math.max(0, to));
    wall0 = performance.now();
    t0 = t;
    paint();
  };
  play.addEventListener("click", toggle);
  scrub.addEventListener("input", () => seek(Number(scrub.value)));
  addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      toggle();
    }
    if (e.code === "ArrowRight") seek(t + (e.shiftKey ? 1 : 1 / fps));
    if (e.code === "ArrowLeft") seek(t - (e.shiftKey ? 1 : 1 / fps));
  });
  paint();
}
