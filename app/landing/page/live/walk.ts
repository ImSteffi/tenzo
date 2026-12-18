// Where the live tour's camera goes: from photograph to photograph, then out of the last one and on through the flat, without a cut.
import { FILM_TALL } from "@/app/new4/luxe/hero-loop";
import { FLAT } from "@/components/ScanStory/tours";
import type { Place, View } from "./splat";

type Photo = { at: Place; lens: number };
/** Where the photographs were really taken from, and how wide the phone saw. Found by laying each photograph over the scan until they
    met (the places in components/ScanStory/tours.ts were found by eye, and are up to half a metre off). */
export const shots: Photo[] = [
  { at: [-1.841, 1.232, -1.808, -55.07, -17.8, -1.35], lens: 101.8 },
  { at: [0.809, 1.188, -2.579, 116, -11.38, 0.35], lens: 103.8 },
  { at: [1.13, 1.209, -0.669, 258.77, -15.5, -2.15], lens: 102.6 },
  { at: [5.599, 1.154, -0.849, 99.26, -8.56, -0.78], lens: 102.1 },
];
export const last = { ...shots[shots.length - 1], src: FLAT.shots[FLAT.shots.length - 1].photo };

/** The round through the whole flat that the films were made of (lxflat and lxflatwide in app/record-scenes), 34 s long. */
const round: Place[] = [[-1.68, 1.4, -1.68, -60.5], [-0.27, 1.4, -1.9, -110.5], [0.95, 1.4, -1.41, -120.5], [2.1, 1.4, -0.62, -140.5], [2.47, 1.4, 0.53, -195.5], [2.02, 1.4, 1.54, -210.5], [1.71, 1.4, 2.22, -210.5], [1.21, 1.4, 3.27, -215.5], [0.62, 1.4, 4.08, -240.5], [1.01, 1.4, 3.61, -340.5], [1.61, 1.4, 2.69, -370.5], [1.36, 1.4, 2.02, -310.5], [0.59, 1.4, 1.56, -290.5], [-0.33, 1.4, 1.14, -240.5], [-1.18, 1.4, 0.82, -210.5], [-0.39, 1.4, 1.05, -120.5], [0.67, 1.4, 1.62, -110.5], [1.61, 1.4, 1.99, -50.5], [2.05, 1.4, 1.44, -30.5], [2.35, 1.4, 0.34, -0.5], [1.85, 1.4, -0.77, 39.5], [0.86, 1.4, -1.46, 19.5], [-0.41, 1.4, -1.87, -20.5]].map(([x, y, z, yaw]) => [x, y, z, yaw, -8, 0]);
const STEP = 34 / round.length;
/** On the way to it: across the living room and through the double doors, as in the story's own film (FLAT.walk). */
const way: { t: number; at: Place }[] = [
  { t: 0, at: last.at },
  { t: 3, at: [...FLAT.walk[0], 0] },
  { t: 5.6, at: [...FLAT.walk[1], 0] },
  { t: 7.6, at: [...FLAT.walk[2], 0] },
];
/** The second the round begins at. */
const JOIN = 9.6;

/** The k-th stop of the whole way: first the way there, then the round, again and again, its headings following on. */
function stop(k: number) {
  if (k < way.length) return way[Math.max(0, k)];
  const j = k - way.length, laps = Math.floor(j / round.length), at = round[j % round.length];
  // (a round ends facing the way it began: its last heading, -20.5, leads on to -60.5 by itself)
  return { t: JOIN + j * STEP, at, laps };
}

/** The place t seconds after leaving the photograph. Through every stop without a corner, whatever the time between them. */
export function walkAt(t: number): Place {
  let k = 0;
  if (t >= JOIN) k = way.length + Math.floor((t - JOIN) / STEP);
  else while (k < way.length - 1 && way[k + 1].t <= t) k++;
  const a = stop(k - 1), b = stop(k), c = stop(k + 1), d = stop(k + 2), gap = c.t - b.t, u = Math.min(1, Math.max(0, (t - b.t) / gap));
  return b.at.map((v, m) => {
    // how fast it goes through each end; it starts out of the photograph from standing still
    const from = k === 0 ? 0 : ((c.at[m] - a.at[m]) / (c.t - a.t)) * gap, to = ((d.at[m] - b.at[m]) / (d.t - b.t)) * gap;
    const u2 = u * u, u3 = u2 * u;
    return v * (2 * u3 - 3 * u2 + 1) + from * (u3 - 2 * u2 + u) + c.at[m] * (3 * u2 - 2 * u3) + to * (u3 - u2);
  });
}

/** The round alone, t seconds into the films of it. (Its second time round, where nothing is left of the way there.) */
export const roundAt = (t: number) => walkAt(JOIN + 34 + t);

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

/** From photograph to photograph: s is 0..4, a whole number for each, as in components/ScanStory. */
export function shotAt(s: number): Photo {
  const i = Math.min(shots.length - 1, Math.floor(s)), go = i === 0 ? 1 : ease((s - i) / 0.52), a = shots[Math.max(0, i - 1)], b = shots[i];
  return { lens: mix(a.lens, b.lens, go), at: a.at.map((v, m) => (m === 3 ? v + ((((b.at[3] - v) % 360) + 540) % 360 - 180) * go : mix(v, b.at[m], go))) };
}

const across = (size: number, degrees: number) => size / 2 / Math.tan((degrees * Math.PI) / 360);
/** A photograph (4:3) fills the view, whatever the shape of that is. */
export const photoFocal = (w: number, h: number, lens: number) => across(Math.max(w, (h * 4) / 3), lens);
/** The tour sees as wide as its films did: 88 degrees on a wide view, 62 on an upright one, and between them while the phone turns. */
export const tourFocal = (w: number, h: number) => across(w, mix(62, 88, ease((w / h - 0.45) / 1.33)));
/** As a film of it, 16:9 and 88 degrees across, would fill the view: the phone and the frame of the showings, and the last step. */
export const filmFocal = (w: number, h: number) => across(Math.max(w, (h * 16) / 9), 88);
/** And as the hero's film did, which its photographs are laid over (app/new4/luxe/hero-loop.ts). */
export const heroFocal = (w: number, h: number) => across(Math.max((w * 9) / 16, h), FILM_TALL);

/** Some of what there is to draw, to see how fast it goes here. */
export const trial = (w: number, h: number): View[] => [0, 4, 12, 21].map(t => ({ at: walkAt(t), w, h, focal: filmFocal(w, h), photo: 0 }));
