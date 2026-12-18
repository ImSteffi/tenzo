// The hero's look round as a thumb does it on the tour, tried out only in the preview: not one smooth turn but strokes. The thumb
// drags (the view speeds up with it), lets go (the view glides on and settles), rests a moment, and comes back for the next.
// The live picture (live/index.ts) and the drawn thumb (hands.ts) both follow this, so they keep time with each other.
// The walk to the middle of the room before it and the walk back after it are as on the front page (hero-loop.ts).
import { heroAt } from "@/app/new4/luxe/hero-loop";

/** The look round in place: from here to there (s) on the hero's clock, a whole turn. */
const FROM = 12, TO = 18;
/** Three strokes, each at its own pace: where the thumb touches down and where it lets go (s), as in the real hands' film
    (concepts/hand-video/map-v4p.json: the source's three real drags in one piece at 1x, so no two strokes are alike). */
const DOWN = [12.0, 14.28, 15.92], UP = [13.34, 15.0, 16.72];
/** How much of the turn each stroke takes; the thumb never drags the same distance twice. */
const SHARE = [0.38, 0.27, 0.35];
/** After letting go the view glides on this long (s, at most), then rests. */
const GLIDE = 0.45;
/** The share of a stroke's turn made while the thumb is down, and the glide's falling off (matched so the speed does not jump). */
const DRAGGED = 0.65, FALL = 3.6;

/** Where in its stroke the look round is at t: which, how far (0..1), and whether the thumb is on the screen. */
export function stroke(t: number) {
  if (t < FROM || t >= TO) return null;
  let i = DOWN.length - 1;
  while (i > 0 && t < DOWN[i]) i--;
  const start = DOWN[i], end = DOWN[i + 1] ?? TO, length = end - start;
  const letGo = (UP[i] - start) / length, still = Math.min(1, (UP[i] - start + GLIDE) / length);
  const p = Math.max(0, (t - start) / length);
  return { i, p, down: p < letGo, letGo, still };
}

/** How far through one stroke's turn it is (0..1). */
function turned(p: number, letGo: number, still: number) {
  if (p < letGo) return DRAGGED * (p / letGo) ** 2;
  const s = Math.min(1, (p - letGo) / (still - letGo));
  return DRAGGED + (1 - DRAGGED) * ((1 - Math.exp(-FALL * s)) / (1 - Math.exp(-FALL)));
}

/** The camera at t: as on the front page, but the look round goes in strokes, and the view nods a little with each drag. */
export function lookAt(t: number) {
  const at = heroAt(t), s = stroke(t);
  if (!s) return at;
  const start = heroAt(FROM)[3], whole = heroAt(TO)[3] - start;
  const done = SHARE.slice(0, s.i).reduce((a, b) => a + b, 0) + SHARE[s.i] * turned(s.p, s.letGo, s.still);
  const nod = Math.sin(Math.PI * Math.min(1, s.p / s.still)) * (s.i % 2 ? -1.2 : 1.5);
  return [at[0], at[1], at[2], start + whole * done, at[4] + nod];
}
