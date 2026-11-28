// The Konect ad's fixed moments, shared by the scenes on both sides of each hand-over so they always agree.
// Hand-overs sit in the voice's gaps, on the music's downbeats (105 BPM, a downbeat every 2.286 s from 0.07).
export const DURATION = 65;
export const FPS = 30;
export const TOUCH = 105 / 30; // 3.5, on the beat at the end of "inside.": the man's fingertips reach the glass's corner
export const H1 = 119 / 30; // 3.967: the glass peels off the table; the plain sheet is beneath
export const S5_AT = 148 / 30; // cut on "same" to the bare chat on ink
export const S6_AT = 225 / 30; // cut on the beat back to the table
export const H2 = 9.21; // the plain chat card, alone on ink, is what beat 3 takes on
/** Where the plain chat sits from the end of the peel to the end of beat 2: [x, y, w, h], screen px. */
export const CHAT_RECT = [120, 150, 880, 660];
export const H3 = 16.07; // dive into the receipt's dashboard row
export const H4 = 25.21; // the black frame peels off
export const H5 = 32.07; // a green panel slides under the phone
export const H6 = 43.5; // the approved card drops into the subscription cards
export const H7 = 52.64; // "3×" fills the frame
export const H8 = 59.5; // the last orange square becomes the orange field
export const H9 = 62.27; // on "Konect" the orange field peels off; the logo is beneath
/** Declared holds: stillness is allowed only here. */
export const HOLDS = [[20.64, 24.55], [63.3, 65]];

// ---------- round 4 (kit-r4.md §5) ----------

/** H6: the approved card on b6's last frame and b7's first. The box is (840, 360) 960×600 in b6's panel space;
 *  on screen it is scaled s about its own centre (1320, 660) and moved by (dx, dy). That is b6's push (1.04 about
 *  (1315, 882), held from f1261) composed with its lift (1.03 about the card's centre, f1292–f1300). */
export const CARD_H6 = { x: 840, y: 360, w: 960, h: 600, s: 1.0712, dx: 0.2, dy: -8.88, shadow: "0 24px 48px rgb(0 0 0 / 0.28)" };
/** H8: beat 8's result line and label as they stand on f1784 (b8's creep 1.02 about (960, 540) included), which b9
 *  redraws on f1785. */
export const B8_END = {
  pct: { text: "90%", size: 428.4, left: 83.1, base: 968.4 },
  fewer: { text: "fewer errors", size: 122.4, left: 978.5, base: 968.4 },
  label: { text: "One client’s results.", x: 120, y: 96, tab: [96, 74, 685, 84] },
};
