// Shorter cuts of the Konect ad, made without touching the scenes: an edit list says which source frame each
// output frame shows. The scenes are pure functions of film time, so frame n of a cut is exactly the full film's
// frame map[n]. konect.html?cut=short45 plays a cut (main.js); scripts/konect-cut.ts prints its timeline.
//
// A segment is [from, to, speed = 1] in SOURCE frames, half-open. Between segments the film hard-cuts, so a segment
// starts where the film already cuts or is at rest. A speed of 2 or 3 steps through a continuous passage; its length
// must be 1 + speed·m, so the first and the last source frame of the window are always shown, and anything that must
// be seen on its exact frame (a landing, a colour change) starts a segment of its own.
//
// The film's cuts sit on a 105 BPM grid (a beat every 17.14 frames). For the music to stay on the cuts, the frames
// removed before each of them are a whole number of half-beats (konect-cut.ts checks this to within a frame), and
// those removed before f1854, where the music's final hit lands, are a whole number of beats that puts it on a bar.
export const CUTS = {
  full: [[0, 1950]],
  // 44.4 s: every beat kept and tightened (plan: "Konect ad: a cut under 45 seconds")
  short45: [
    // b1: the ad, the pane, "Check what's inside."; the peel and throw at 2x
    [0, 119], [119, 142, 2],
    // b2: two of the four skins (support, ops); back on the table; the pill's peel and the ink wipe
    [148, 172], [206, 240], [257, 277],
    // b3: "Rent it. Rebrand it. Bill you." and the seal; not the footage panel, the prompt or the dive
    [277, 431],
    // b4: only the black hold: "Nobody" lands, the cursor's wiggle is skipped, its travel and the waits at 2x,
    // "shows you what's underneath.", the dog-ear and the yank
    [620, 630], [647, 692, 2], [692, 709], [709, 736, 2], [736, 763],
    // b5: the windows and the Konect card; the four folds at 2x; "All of this -> one chat." (out before the card's
    // own message starts typing: it could not be read in the time left)
    [763, 826], [826, 895, 2], [895, 937],
    // b6: in on the film's own cut to the typed request, so the request and its send are seen (the wait at 2x, the
    // send on its own frame); the slide; "Managed for you." and the card (part of the working mark, then the build);
    // the tap and "Approved by you."
    [1048, 1056], [1056, 1071, 2], [1071, 1119], [1138, 1194], [1211, 1305],
    // b7: the pile and "One price."; "AI included."; the cards close to a line from the first frame of the move (the
    // shutter itself at 1x, the line turning green on its own frame); "Nearly 3x the output." held long enough to
    // read; the growth at 2x from its first frame
    [1305, 1372], [1372, 1391, 3], [1391, 1409], [1429, 1452, 2], [1452, 1460], [1460, 1477, 2], [1477, 1547], [1551, 1580, 2],
    // b8: the lanes at 2x; "5 -> 14", "90% fewer errors", the orange take-over
    [1580, 1581], [1581, 1650, 2], [1650, 1785],
    // b9: straight to the results line splitting apart; "Stop paying for wrappers." with its full hold; the dog-ear
    // growing from its first frame, the yank and the end card
    [1785, 1786], [1803, 1950],
  ],
};

/** The table of an edit list: map[n] is the source frame shown on output frame n. outOf(f) is the first output frame
 *  that shows source frame f or a later one (when something that begins on f is first seen); shown(f) says whether
 *  f itself is shown. Throws on a list that breaks the rules above. */
export function compile(segments) {
  const map = [];
  const spans = []; // [outFrom, outTo, from, to, speed] per segment
  let end = 0;
  for (const [a, b, x = 1] of segments) {
    const L = b - a;
    if (!Number.isInteger(x) || x < 1 || a < end || L < 1 || (L - 1) % x) throw new Error(`cut [${a}, ${b}) x${x}: must start at or after ${end} and have length 1 + ${x}m`);
    const o = map.length;
    for (let f = a; f < b; f += x) map.push(f);
    spans.push([o, map.length, a, b, x]);
    end = b;
  }
  const outOf = (f) => {
    let lo = 0, hi = map.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (map[m] >= f) hi = m;
      else lo = m + 1;
    }
    return lo;
  };
  return { map, spans, outOf, shown: (f) => map[outOf(f)] === f };
}
