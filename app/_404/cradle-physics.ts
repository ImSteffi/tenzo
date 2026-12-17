/**
 * A Newton's cradle: equal pendulums whose balls just touch at rest (pivots one diameter apart), so ball i overlaps
 * ball i + 1 exactly when its angle is past that ball's. Angles in radians from hanging straight down; positive swings right.
 */
export type Cradle = { a: number[]; w: number[] };

export const cradle = (n: number): Cradle => ({ a: Array(n).fill(0), w: Array(n).fill(0) });

/** How hard gravity pulls (g / length, 1/s²) for a swing that takes `period` seconds there and back. */
export const pull = (period: number) => (2 * Math.PI / period) ** 2;

const BOUNCE = 0.998; // what a click between two balls keeps of their speed

/**
 * Moves the cradle on by dt seconds. `held` is the ball the visitor holds (its angle is set from outside), or -1:
 * a held ball does not swing, and the balls it is pushed into move with it.
 */
export function step(c: Cradle, dt: number, k: number, drag: number, held = -1) {
  const { a, w } = c, n = a.length;
  for (let i = 0; i < n; i++) {
    if (i === held) continue;
    w[i] += (-k * Math.sin(a[i]) - drag * w[i]) * dt;
    a[i] += w[i] * dt;
  }
  // Pushed by the hand: the balls in the way go where the held one is, at its speed.
  if (held >= 0) {
    for (let j = held + 1; j < n; j++) if (a[j] < a[j - 1]) { a[j] = a[j - 1]; w[j] = Math.max(w[j], w[j - 1]); }
    for (let j = held - 1; j >= 0; j--) if (a[j] > a[j + 1]) { a[j] = a[j + 1]; w[j] = Math.min(w[j], w[j + 1]); }
  }
  // Collisions. Equal balls trade speeds; one sweep per ball carries a hit through a row of touching balls in a single step.
  for (let pass = 0; pass < n; pass++) {
    for (let i = 0; i < n - 1; i++) {
      const j = i + 1;
      if (a[i] < a[j] - 1e-9 || i === held || j === held) continue; // apart, or the hand decides
      if (w[i] > w[j]) { // closing in
        const mid = (w[i] + w[j]) / 2, half = (BOUNCE * (w[i] - w[j])) / 2;
        w[i] = mid - half;
        w[j] = mid + half;
      }
      if (a[i] > a[j]) a[i] = a[j] = (a[i] + a[j]) / 2; // no overlap
    }
  }
}

/** True once nothing moves any more. */
export const still = (c: Cradle) => c.w.every((v) => Math.abs(v) < 1e-3) && c.a.every((v) => Math.abs(v) < 1e-3);

if (process.env.NODE_ENV !== "production") {
  // self-check: let go of the right ball, and within one swing the left one flies out about as far while the middle three stay put
  const c = cradle(5), k = pull(1.6);
  c.a[4] = 0.5;
  let left = 0, middle = 0;
  for (let t = 0; t < 1; t += 1 / 600) { step(c, 1 / 600, k, 0.05); left = Math.min(left, c.a[0]); middle = Math.max(middle, ...c.a.slice(1, 4).map(Math.abs)); }
  console.assert(left < -0.44 && middle < 0.03, "cradle: one ball in should send one ball out");
}
