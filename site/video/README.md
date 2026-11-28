# Demo video

A 47-second demo of reanimate, without sound, its cuts on a 90 bpm grid. It's a web page: every frame is drawn from the time alone, then screenshotted and encoded, so the render is frame-exact. Commands run from `site/`.

| Time | Bars | What |
|---|---|---|
| 0–2 s | intro | `/reanimate` slides in with onion-skin frames behind it |
| 2–6.2 s | 0–1.5 | a picker wheel of things to ask for, one a beat; the last is entered |
| 6.2–15.5 s | 1.5–5 | the clones, big, one every two beats: React Bits' fading stars, Stripe, Liveblocks, WorkOS, Clerk |
| 15.5–23.5 s | 5–8 | the Resend cube up close; the camera pulls back to all 18 in a mosaic, which winds into a turning helix |
| 23.5–39.5 s | 8–14 | how it works, on three clones at once (stripe.com's Agentic commerce card, the resend.com cube, clerk.com's Session management card): record, spec, build, verify, repeat (the copies' pixel difference shrinking each round) |
| 39.5 s–end | 14–17 | the install command; `/reanimate`, gray all video, turns to ink |

## Make it

```sh
bun video/scripts/clips.ts     # records the 18 clones into video/clips/ (about 3 minutes)
bun video/scripts/render.ts    # video/out/reanimate-demo.mp4, 1920x1080, 60 fps
bun video/scripts/publish.ts   # public/demo.mp4 for the site, and the README's preview, ../.github/assets/demo.webp
```

`clips.ts` films each clone on the skill's virtual clock (`skills/reanimate/scripts/capture.ts --clock virtual`) at 2x and 60 fps, so a clip comes out the same on every run. For "how it works" it also films clerk.com's Session management card and its copy the same way (`how-clerk-*`), and cuts the originals and copies of the other two out of the site's recordings (`public/media/stripe-bento/compare.mp4` and `resend-cube/compare.mp4`, as `how-stripe-*` and `how-resend-*`; `--only compare` redoes just those). `--only <slug>,…` redoes some.

`render.ts` options: `--scale 2` draws at 3840x2160 and scales down (sharper, about 4x slower); `--size 3840x2160` keeps it; `--from 12 --to 29` renders a section; `--stills 1.5,13.2` writes PNGs of single moments to `video/out/stills/`. It needs Playwright's Chromium and `ffmpeg` on PATH. `publish.ts` makes a smaller copy that the site serves at `/demo.mp4` (the README links to it), and the README's preview: a few moments of the video, cross-faded into a 20-second loop. It needs `ffmpeg`, `cwebp` and `webpmux`.

## The Vercel video

`vercel.html` is a second video on the same stage and renderer: 37.6 s of the six Vercel clones (vercel.com, nextjs.org, turborepo.com), each next to its original, then all six at once and the install command. Its scenes are in `src/vercel/`; `shots.js` lists the shots, their timing and their numbers. The pairs are the site's own recordings, kept lined up by `record-media`:

```sh
bun run media --only vercel-previews,vercel-hero,vercel-fluid,vercel-workflow,turborepo-gauge,nextjs-rsc --keep <dir>
bun video/scripts/clips.ts --masters <dir>        # each as <slug>-reference and <slug>-copy
bun video/scripts/render.ts --page vercel.html     # video/out/vercel.mp4
```

The player is at `/video/vercel.html` on `serve.ts`.

## The Konect ad

`konect.html` is a third video on the same stage and renderer: a 65-second ad for Konect, cut to a voiceover. Type and drawn interface only, no recorded clips. Its scenes are in `src/konect/`; `main.js` lists them.

```sh
bun video/scripts/render.ts --page konect.html     # video/out/konect.mp4, silent
bun video/scripts/konect-audio.ts mux              # video/out/konect-ad.mp4, with the voice and the music
```

The voiceover is nine lines in `assets/konect/vo/`, and `src/konect/vo.js` says when each word starts; the scenes read their timing from it, so pictures land on the words. To change the script, edit the lines in `scripts/konect-audio.ts`, then run `voice` and `timings` (both call the Gemini API and need `GEMINI_API_KEY`), and move any line's start there if it now runs into the next. `assets/konect/music.mp3` sits under the voice and dips while it speaks; delete it for voice only.

The chat at 33–44 s is drawn, not filmed. The player is at `/video/konect.html` on `serve.ts` (it has no sound).

### A shorter cut

`konect.html?cut=short45` plays a 44-second cut of the same scenes. Nothing is redrawn: `src/konect/cuts.js` lists, as segments of the 65 s film, which source frame each frame of the cut shows (some ranges are skipped, a few continuous passages step at 2× or 3×), and the stage draws through that table. So a frame of the cut is exactly a frame of the full film.

```sh
bun video/scripts/konect-cut.ts short45 --json cut.json          # the cut's timeline, and whether its rules hold
bun video/scripts/render.ts --page konect.html --query cut=short45 --tag short45 --scale 2 --tune film
bun video/scripts/konect-audit.ts --cut short45                  # footage share, clip scale, word frames
```

`konect-cut.ts` checks that speed windows show their first and last frames, that hand-over frames stay neighbours, and that the frames removed before each cut that sits on the music are a whole number of half-beats, so the 105 BPM grid still holds. The cut's voice lines, their placed start times, its subtitles and its music are in `assets/konect/short45/`, `assets/konect/vo2/short45-*` and `assets/konect/music2/`; `scripts/konect-sound/README.md` says how they are made.

## Edit it

```sh
bun video/scripts/serve.ts     # http://localhost:4700/video/
```

A player: space plays and pauses, ←/→ step a frame (shift: a second), `?t=12.5` starts there. Each scene is a module in `src/` with `from`, `to`, `init(root)` and `render(t)`, and optionally `shift` to keep its own clock (`how.js` is timed as if it began at 12.86 s and plays 4 bars later); `src/lib.js` has the beat grid (`bar(n)`, `beat(n)`), easing and the blur-and-fade helper the transitions share.
