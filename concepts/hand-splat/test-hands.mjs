// A made-up hands splat to try the moving thumbs with before the real one is made from photographs: a phone held on its side (its
// screen empty, as the green screen will be cut out), two hands round its ends, each thumb three pieces over the glass, and the rig
// that goes with it. Writes <out>.ply and <out>.json; make.sh (or splat-transform by hand) makes the .sog.
//   node concepts/hand-splat/test-hands.mjs public/landing/hands/test [--green]
// --green: the screen green, as in the photographs (PILDISTAMINE.md), to make made-up photographs of it (test-photos.py).
// Coordinates as a scan's file has them: the renderer turns every scan half round z (x and y change sign), so they are written that way.
import { writeFileSync } from "node:fs";

const out = process.argv[2] ?? "test-hands", green = process.argv.includes("--green");
/** One phone unit (hands.ts draws the phone 195 by 90 of them) in metres: a 146 mm phone. */
const U = 0.00075;
const splats = [];
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const gauss = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());

/** A splat at u, v, w (phone units: across, down, towards the camera), round, of size s (units), colour rgb (0..1). */
function splat([u, v, w], s, [r, g, b], opacity = 0.95, flat = null) {
  // flat: the normal of a surface it lies on; the splat is then thin across it
  const scale = flat ? [s, s, s * 0.25] : [s, s, s];
  let q = [1, 0, 0, 0];
  if (flat) {
    // turn z onto the normal
    const [nx, ny, nz] = flat, axis = [-ny, nx, 0], l = Math.hypot(...axis), angle = Math.acos(Math.max(-1, Math.min(1, nz)));
    if (l > 1e-6) q = [Math.cos(angle / 2), ...axis.map(a => (a / l) * Math.sin(angle / 2))];
  }
  splats.push({ p: [u * U, -v * U, w * U], scale: scale.map(x => x * U), q, c: [r, g, b], opacity });
}

const skin = [0.86, 0.62, 0.5], light = [-0.3, -0.5, 0.8];
const lit = (c, n, k = 1) => { const d = Math.max(0, (n[0] * light[0] - n[1] * light[1] + n[2] * light[2]) / Math.hypot(...light)); return c.map(x => Math.min(1, x * (0.55 + 0.55 * d) * k)); };
const jitter = (c, by = 0.03) => c.map(x => Math.max(0, Math.min(1, x + gauss() * by)));

/** A capsule's skin from a to b, radius ra to rb, with spacing d. */
function capsule(a, b, ra, rb, colour, d = 1.6, nail = false) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...ab), dir = ab.map(x => x / long);
  const side = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1 = norm(cross(dir, side)), e2 = cross(dir, e1);
  const steps = Math.ceil((long + ra + rb) / d);
  for (let i = 0; i <= steps; i++) {
    const t = -ra + (i / steps) * (long + ra + rb), f = Math.max(0, Math.min(1, t / long)), r0 = ra + (rb - ra) * f;
    // the round ends
    const over = t < 0 ? -t : t > long ? t - long : 0, r = Math.sqrt(Math.max(0, r0 * r0 - over * over));
    const around = Math.max(6, Math.ceil((2 * Math.PI * r) / d));
    for (let j = 0; j < around; j++) {
      const a2 = (j / around) * 2 * Math.PI, n = e1.map((x, m) => x * Math.cos(a2) + e2[m] * Math.sin(a2));
      const centre = a.map((x, m) => x + dir[m] * t), p = centre.map((x, m) => x + n[m] * r), normal = n.map((x, m) => (x * r + dir[m] * (t < 0 ? t : t > long ? t - long : 0)));
      const nn = norm(normal);
      // the nail: near the tip, on the side towards the camera
      const isNail = nail && t > long - 2 && nn[2] > 0.55;
      splat(p, d * 0.75, jitter(lit(isNail ? [0.96, 0.8, 0.74] : colour, nn, isNail ? 1.05 : 1)), 0.97, nn);
    }
  }
}
function ellipsoid(c, [rx, ry, rz], colour, d = 2.2) {
  const n = Math.ceil((4 * Math.PI * ((rx * ry + ry * rz + rx * rz) / 3)) / (d * d));
  for (let i = 0; i < n; i++) {
    const z = 2 * random() - 1, a = 2 * Math.PI * random(), s = Math.sqrt(1 - z * z), unit = [s * Math.cos(a), s * Math.sin(a), z];
    const p = [c[0] + unit[0] * rx, c[1] + unit[1] * ry, c[2] + unit[2] * rz], nn = norm([unit[0] / rx, unit[1] / ry, unit[2] / rz]);
    splat(p, d * 0.8, jitter(lit(colour, nn)), 0.97, nn);
  }
}
function norm(a) { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

// The phone: 195 by 90 by 10, corners of 12; the glass (screen) 3.5 in from its edge, left empty.
const inRound = (u, v, x0, y0, x1, y1, r) => {
  const cx = Math.max(x0 + r, Math.min(x1 - r, u)), cy = Math.max(y0 + r, Math.min(y1 - r, v));
  return u >= x0 && u <= x1 && v >= y0 && v <= y1 && Math.hypot(u - cx, v - cy) <= r;
};
for (let u = 0; u <= 195; u += 1.2) for (let v = 0; v <= 90; v += 1.2) {
  if (!inRound(u, v, 0, 0, 195, 90, 12)) continue;
  const bezel = !inRound(u, v, 3.5, 3.5, 191.5, 86.5, 9), island = u >= 7 && u <= 12.4 && v >= 36 && v <= 54;
  if (bezel) splat([u, v, 0], 0.9, jitter([0.09, 0.09, 0.11], 0.01), 0.99, [0, 0, 1]);
  else if (island) splat([u, v, 0.05], 0.9, [0.02, 0.02, 0.025], 0.99, [0, 0, 1]);
  else if (green) splat([u, v, 0.02], 0.9, jitter([0.2, 0.8, 0.32], 0.01), 0.99, [0, 0, 1]);
  splat([u, v, -10], 0.9, jitter([0.16, 0.17, 0.2], 0.01), 0.99, [0, 0, -1]);
}
// its sides
for (let i = 0; i < 1400; i++) {
  const t = (i / 1400) * 2 * (195 + 90), [u, v, n] = t < 195 ? [t, 0, [0, -1, 0]] : t < 285 ? [195, t - 195, [1, 0, 0]] : t < 480 ? [480 - t, 90, [0, 1, 0]] : [0, 570 - t, [-1, 0, 0]];
  if (!inRound(Math.min(194.5, Math.max(0.5, u)), Math.min(89.5, Math.max(0.5, v)), 0, 0, 195, 90, 12)) continue;
  for (let w = -10; w <= 0; w += 1.2) splat([u, v, w], 0.9, jitter([0.24, 0.25, 0.28], 0.02), 0.99, n);
}

// The hands. Right: the thumb from the root of it beside the phone's right end, over the glass, its tip on the shutter (180.5, 45).
const thumbs = {
  right: { joints: [[215, 125, -35], [212, 85, 8], [195, 62, 13], [183, 47, 9]], radius: [16, 12.5, 10.5, 9] },
  left: { joints: [[-15, 140, -35], [-12, 105, 6], [2, 85, 12], [13, 71, 9]], radius: [16, 12.5, 10.5, 9] },
};
for (const side of ["left", "right"]) {
  const { joints: j, radius: r } = thumbs[side], m = side === "right" ? 1 : -1, x = (u) => (side === "right" ? u : 195 - u);
  for (let k = 0; k < 3; k++) capsule(j[k], j[k + 1], r[k] * 0.92, r[k + 1] * 0.92, skin, 1.5, k === 2);
  // the palm behind the phone's end, the fingers along its back, the wrist going down
  ellipsoid([x(215), 100, -42], [30, 46, 20], skin);
  for (const [i, v] of [10, 31, 52, 73].entries()) capsule([x(232), v + 6, -26], [x(150 + i * 6), v, -17], 9, 7.5, skin, 1.8);
  capsule([x(222), 125, -48], [x(232 + m * 0 + (side === "right" ? 34 : -34)), 430, -70], 28, 32, [0.2, 0.22, 0.27], 2.6);
}

// .ply as 3DGS tools write it (and splat-transform reads it): the file's coordinates are the scan's turned half round z.
const props = ["x", "y", "z", "f_dc_0", "f_dc_1", "f_dc_2", "opacity", "scale_0", "scale_1", "scale_2", "rot_0", "rot_1", "rot_2", "rot_3"];
const head = `ply\nformat binary_little_endian 1.0\nelement vertex ${splats.length}\n${props.map(p => `property float ${p}`).join("\n")}\nend_header\n`;
const body = new Float32Array(splats.length * props.length);
splats.forEach(({ p, scale, q, c, opacity }, i) => {
  // (turning half round z: x and y change sign, and the turn is turned with it)
  body.set([-p[0], -p[1], p[2], ...c.map(x => (x - 0.5) / 0.28209479177387814), Math.log(opacity / (1 - opacity)), ...scale.map(Math.log), -q[3], -q[2], q[1], q[0]], i * props.length);
});
writeFileSync(`${out}.ply`, Buffer.concat([Buffer.from(head), Buffer.from(body.buffer)]));
const file = (p) => [-p[0] * U, p[1] * U, p[2] * U];
const rig = {
  phone: { origin: [0, 0, 0], right: [-U, 0, 0], down: [0, U, 0] },
  distance: 0.5,
  thumbs: Object.fromEntries(Object.entries(thumbs).map(([side, t]) => [side, { joints: t.joints.map(file), radius: t.radius.map(r => r * U * 1.25), blend: 0.007 }])),
  photographed: { left: [13, 71], right: [183, 47] },
  made: "concepts/hand-splat/test-hands.mjs (made up, to try the thumbs)",
};
writeFileSync(`${out}.json`, JSON.stringify(rig, null, 2));
console.log(`${splats.length} splats -> ${out}.ply, ${out}.json`);
