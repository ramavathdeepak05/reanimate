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
// Round 4 (spec-r4.md §2), each scene in its own file with its own konect-bN.css:
//   b3  9.21 – 16.07   "Rent it. Rebrand it. Bill you."
//   b4  16.07 – 25.43  "Nobody shows you what's underneath." (drawn above b5 to f762: .scene--b4 { z-index: 2 })
//   b5  24.57 – 32.07  "All of this → one chat." (drawn from f737, under b4's sheet)
//   b6  32.07 – 43.50  "Managed for you. Approved by you."
//   b7  43.50 – 52.64  "One price. AI included. Nearly 3× the output."
//   b8  52.64 – 59.50  "5 → 14 · 90% fewer errors"
//   b9  59.50 – 65     "Stop paying for wrappers." and the end card
// konect.html?cut=short45 plays a shorter cut of the same scenes (cuts.js; render.ts --query cut=short45): the
// stage then shows, for each frame of the cut, the source frame the edit list names.
import { start } from "../stage.js";
import { DURATION, FPS } from "./shots.js";
import { loadClips } from "./kit.js";
import { CUTS, compile } from "./cuts.js";

const ALL = ["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9"];
const query = new URLSearchParams(location.search);
const pick = query.get("scenes");
const names = pick ? pick.split(",") : ALL;
const cut = query.get("cut");
if (cut && !CUTS[cut]) throw new Error(`cut: one of ${Object.keys(CUTS).join(", ")}`);
const remap = cut ? compile(CUTS[cut]).map : null;

document.getElementById("stage").classList.add("k");
await loadClips("clips/konect.json");
const scenes = await Promise.all(names.map((n) => import(`./${n}.js`)));
start({
  scenes,
  duration: remap ? remap.length / FPS : DURATION,
  fps: FPS,
  remap,
  clips: "clips/konect.json",
  fonts: [
    "360 104px 'Space Grotesk'", "400 128px Geist", "500 28px Geist", "400 30px Inter", "500 30px Inter", "600 30px Inter", "500 28px 'JetBrains Mono'",
    // round 4 (kit-r4.md §6)
    "500 250px 'Space Grotesk'", "500 50px 'Space Grotesk'",
    "500 40px 'JetBrains Mono'", "600 54px 'JetBrains Mono'", "500 22px 'JetBrains Mono'",
    "500 26px Geist", "500 30px Geist",
    "650 64px Inter", "650 60px Inter", "500 84px Inter", "600 40px Inter", "500 44px Inter", "400 36px Inter", "400 34px Inter",
  ],
});
