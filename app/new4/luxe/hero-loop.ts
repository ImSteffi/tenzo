// The front page hero: one loop through a scanned room. A phone takes four photographs round the room, then the scan it
// makes looks once round the room from its middle, and walks back to where the first photograph was taken.
// The film (public/scenes/lxloop.mp4, not in the repository) is recorded from this timeline, and the page lays the
// viewfinder, the flash and the photographs over the film from the same timeline, so they meet it exactly.
//
// The places are the photographs' own: x, y, z in metres, heading and tilt in degrees, as the viewer's camera takes them.
// "tall" is how tall the photograph sees, in degrees. The values below are placeholders for a 6 x 5 m room: replace them
// with your own scan's camera positions, and put the photographs in public/sample/ (git-ignored).

export const FILM_TALL = 76;

export const PHOTOS = [
  { src: "/sample/hero-1.webp", at: [-2, 1.3, -1.5, 225, -14], tall: 73 },
  { src: "/sample/hero-2.webp", at: [2, 1.4, -1.5, 135, -13], tall: 74.5 },
  { src: "/sample/hero-3.webp", at: [2, 1.1, 1.5, 0, -5], tall: 76.5 },
  { src: "/sample/hero-4.webp", at: [-2, 1.35, 1.5, 70, -16], tall: 81.5 },
] as const;

// where it stands to look round: the middle of the room
const MIDDLE = [0, 1.4, 0];

// "steady": the look round turns at one speed, easing only into it and out of it; every other move eases all the way
type Key = { t: number; at: number[]; steady?: boolean };
const P = PHOTOS.map((p) => p.at as readonly number[]);
const turned = (at: readonly number[], by: number) => [at[0], at[1], at[2], at[3] + by, at[4]];
// Headings follow on from each other, all turning the same way (clockwise, the heading falling), so the film never swings
// back: from the last photograph it turns to face the way the first one does, looks a whole turn round,
// and walks back to the first photograph facing that way.
export const KEYS: Key[] = [
  { t: 0, at: [...P[0]] },
  { t: 1.0, at: [...P[0]] },
  { t: 3.0, at: [...P[1]] },
  { t: 4.0, at: [...P[1]] },
  { t: 6.6, at: turned(P[2], -360) },
  { t: 7.6, at: turned(P[2], -360) },
  { t: 9.0, at: [...P[3]] },
  { t: 10.0, at: [...P[3]] },
  { t: 12.0, at: [...MIDDLE, P[0][3] - 360, -6] },
  { t: 18.0, at: [...MIDDLE, P[0][3] - 720, -6], steady: true },
  { t: 20.2, at: turned(P[0], -720) },
];
export const LENGTH = 20.2;

// when each photograph is taken (the flash), and how long the look round lasts: what the page shows over the film
export const SHUTTER = [0.5, 3.5, 7.1, 9.5];
export const LOOK = [10.0, 20.2] as const;

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// one speed, with a ramp of r at each end (the share of the time it takes to get up to speed)
const steady = (k: number, r = 0.15) =>
  k < r ? (k * k) / (2 * r * (1 - r)) : k > 1 - r ? 1 - ((1 - k) * (1 - k)) / (2 * r * (1 - r)) : (k - r / 2) / (1 - r);

/** Where the camera is t seconds into the loop: [x, y, z, heading, tilt]. */
export function heroAt(t: number) {
  const s = ((t % LENGTH) + LENGTH) % LENGTH;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].t <= s) i++;
  const a = KEYS[i], b = KEYS[i + 1], u = Math.min(1, (s - a.t) / (b.t - a.t)), k = b.steady ? steady(u) : ease(u);
  return a.at.map((v, m) => v + (b.at[m] - v) * k);
}
