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
