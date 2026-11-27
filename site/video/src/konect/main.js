// The Konect ad: 65 s at 30 fps, every scripted visual the main picture of its beat, real stock footage in
// tiles and filmed devices, cut to the existing voiceover (word times measured in cues.js). Same stage and
// renderer as the demo video:
//   bun video/scripts/konect-footage.ts              # prepares the footage (see assets/konect/footage.json)
//   bun video/scripts/render.ts --page konect.html --tune film
// konect.html?scenes=b3,b4 shows only those scenes (render.ts --query scenes=b3,b4).
// Scenes, with the hand-overs between them in shots.js:
//   b1  0 – 4.94    Sales AI's brand panel beside real footage; its price, a sticker a month; "Check what's
//                   inside." as his finger comes down; the skin peels and the camera pulls back to the row
//   b2  4.94 – 9.66 the row of five products: badges on, skins peel in a cascade, five identical chats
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
  fonts: ["500 100px 'Space Grotesk'", "400 30px Inter", "600 30px Inter", "500 30px 'JetBrains Mono'", "700 60px Geist"],
});
