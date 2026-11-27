// The Konect ad: 65 s of type and drawn interface, cut to the voiceover (word timings in vo.js, written
// by scripts/konect-audio.ts). Same stage and renderer as the demo video:
//   bun video/scripts/render.ts --page konect.html    # out/konect.mp4, silent
//   bun video/scripts/konect-audio.ts mux             # out/konect-ad.mp4, with the voice (and music)
// Scenes, with the line of the voiceover each one is cut to:
//   hook      0 – 9      a made-up AI product peels off like a sticker; four more do the same (lines 1–2)
//   invoice   9 – 17     rent it, rebrand it, bill you (line 3)
//   dash     17 – 25.5   a cursor hunts through a dashboard, then text on black (line 4)
//   fold     25.5 – 33   the windows on a monitor drop into a phone, one chat (line 5)
//   demo     32.6 – 44.5 ask in chat, approve, logged (line 6)
//   price    44.5 – 53   a pile of subscriptions becomes one price; ×3 (line 7)
//   proof    53 – 60     5 → 14, 90% (line 8)
//   end      60 – 65     "Stop paying for wrappers.", the logo (line 9)
import { start } from "../stage.js";
import { DURATION } from "./vo.js";
import * as hook from "./hook.js";
import * as invoice from "./invoice.js";
import * as dash from "./dash.js";
import * as fold from "./fold.js";
import * as demo from "./demo.js";
import * as price from "./price.js";
import * as proof from "./proof.js";
import * as end from "./end.js";

document.getElementById("stage").classList.add("k");
start({
  scenes: [hook, invoice, dash, fold, demo, price, proof, end],
  duration: DURATION,
  clips: false,
  fonts: ["500 100px Inter", "600 100px Inter", "400 20px Inter", "600 100px 'Space Grotesk'", "500 20px 'JetBrains Mono'"],
});
