// The Konect ad: 65 s at 30 fps, every scripted visual the main picture of its beat, real stock footage in
// tiles and filmed devices, cut to the existing voiceover (word times measured in cues.js). Same stage and
// renderer as the demo video:
//   bun video/scripts/konect-footage.ts              # prepares the footage (see assets/konect/footage.json)
//   bun video/scripts/render.ts --page konect.html --tune film
// konect.html?scenes=b3,b4 shows only those scenes (render.ts --query scenes=b3,b4).
// Scenes, with the hand-overs between them in shots.js:
//   b1  0 – 4.93    Sales AI's own ad; its frosted dashboard lying on a real sales team's table; "Check what's
//                   inside." on a violet panel as a real hand reaches the pane's corner; the pane peels off the
//                   table, a plain frosted sheet with the bare chat beneath
//   b2  4.93 – 9.21 the bare chat on ink, four more products' skins slapped on and torn off, "Same AI. New logo.";
//                   back on the table, logos flick through the chat's header; ink wipes in, leaving the chat card
import { start } from "../stage.js";
import { DURATION, FPS } from "./shots.js";
import { loadClips } from "./kit.js";

const ALL = ["b1", "b2"];
const pick = new URLSearchParams(location.search).get("scenes");
const names = pick ? pick.split(",") : ALL;

document.getElementById("stage").classList.add("k");
await loadClips("clips/konect.json");
const scenes = await Promise.all(names.map((n) => import(`./${n}.js`)));
start({
  scenes,
  duration: DURATION,
  fps: FPS,
  clips: "clips/konect.json",
  fonts: ["360 104px 'Space Grotesk'", "400 128px Geist", "500 28px Geist", "400 30px Inter", "500 30px Inter", "600 30px Inter", "500 28px 'JetBrains Mono'"],
});
