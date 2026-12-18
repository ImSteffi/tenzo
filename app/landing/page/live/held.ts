// The hands that hold the hero's phone, as a splat of their own (made from photographs: concepts/hand-splat), drawn by the worker
// (draw.ts) on a canvas of their own over the page, where the drawn hands were. Only the thumbs move: each is three bones (from the
// root of the thumb in the palm to its knuckle, to its last joint, to its tip) that turn about its joints, and a splat near a joint
// goes partly with the bone on either side, so the thumb bends smoothly. The page says where each thumb's tip is to be (hands.ts:
// on the shutter, on the stick, swiping across the screen), and the bones are turned until it is there.
// The splat comes with a rig (a .json beside the .sog), in the file's own coordinates, metres:
//   phone: where the phone is: its top left corner and one unit to the right and one down, in the units hands.ts draws in (195 by 90)
//   distance: how far in front of the phone the camera is (m); the phone fills the same place on the page as the drawn one
//   thumbs.left / thumbs.right: joints, four points from the root of the thumb to its tip; radius at each (m); blend: how far either
//     side of a joint the bones are blended (m); hinge: the axis two of its joints bend about (the knuckle and the last joint)
//   photographed: where each thumb's tip was on the screen in the photographs, in phone units
import { Splat, type Seen } from "./splat";

type Vec = number[];
export type Thumb = { joints: Vec[]; radius: number[]; blend?: number; hinge?: Vec };
export type Rig = {
  phone: { origin: Vec; right: Vec; down: Vec };
  distance: number;
  thumbs: { left: Thumb; right: Thumb };
  photographed: { left: Vec; right: Vec };
};
/** Where each thumb's tip is to be: across and down the phone, and how far off its glass, in phone units. */
export type Pose = { left: Vec; right: Vec };
/** What the canvas covers, in phone units: left, top, right, bottom (as hands.ts places it). */
export type Held = { w: number; h: number; box: Vec; pose: Pose };

const SIDES = ["left", "right"] as const;
/** The phone's glass, in phone units (as hands.ts draws it): left, top, right, bottom. */
const SCREEN = [3.5, 3.5, 191.5, 86.5];
/** Each thumb's first bone; bone 0 stands still. */
const FIRST = { left: 1, right: 4 };
/** How far each joint may turn from where it was photographed (degrees): the root of the thumb any way, the other two about the hinge. */
const LIMIT = [60, 40, 35];
/** How readily each joint turns: the root most, so the thumb sweeps from its root as a real one does rather than curling at its tip. */
const EASE = [1, 0.55, 0.4];

const sub = (a: Vec, b: Vec) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec, b: Vec, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The file's coordinates as the scan's (splat.ts turns every scan half round z). */
const flip = (a: Vec) => [-a[0], -a[1], a[2]];
/** A turn by angle (radians) about axis, as a 3 by 3, by rows. */
function turn(axis: Vec, angle: number) {
  const [x, y, z] = norm(axis), c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
const apply = (m: number[], v: Vec) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const times = (a: number[], b: number[]) => a.map((_, i) => { const r = (i / 3) | 0, c = i % 3; return a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; });
/** A turn given as its axis times its angle (radians). */
const turnBy = (v: Vec) => { const angle = Math.hypot(v[0], v[1], v[2]); return angle < 1e-12 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : turn(v, angle); };

/** Where a thumb's joints are, and how each bone is turned, with each joint turned by the axis-angle in turns (three each, in the
    bone before's own frame as it was photographed). */
function bend(joints: Vec[], by: number[]) {
  let whole = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const at = [joints[0]], turns: number[][] = [];
  for (let k = 0; k < 3; k++) {
    whole = times(whole, turnBy(by.slice(k * 3, k * 3 + 3)));
    turns.push(whole);
    at.push(add(at[k], apply(whole, sub(joints[k + 1], joints[k]))));
  }
  return { at, turns };
}

/** Turns a thumb's joints until its tip is at target, or as near as the joints allow (damped least squares): every step moves each
    joint as the tip would follow it, the root most (EASE), none past its LIMIT, and a joint with a hinge only about it. */
function reach(joints: Vec[], target: Vec, hinge?: Vec) {
  const by = new Array<number>(9).fill(0), long = Math.hypot(...sub(joints[3], joints[0])), damp = (0.12 * long) ** 2, nudge = 1e-4;
  const free = (i: number) => !(hinge && i >= 3);
  const tipFor = (b: number[]) => bend(joints, b).at[3];
  for (let step = 0; step < 30; step++) {
    const tip = tipFor(by), miss = sub(target, tip);
    if (Math.hypot(...miss) < long * 1e-3) break;
    // how the tip moves for each joint's each way of turning (a hinge: about it only)
    const ways: Vec[] = [], cols: Vec[] = [];
    for (let i = 0; i < 9; i++) {
      if (!free(i)) continue;
      ways.push([i]);
      const b = [...by];
      b[i] += nudge;
      cols.push(sub(tipFor(b), tip).map(v => (v / nudge) * EASE[(i / 3) | 0]));
    }
    if (hinge) for (const k of [1, 2]) {
      const b = [...by];
      for (let m = 0; m < 3; m++) b[k * 3 + m] += hinge[m] * nudge;
      ways.push([-k]);
      cols.push(sub(tipFor(b), tip).map(v => (v / nudge) * EASE[k]));
    }
    // (J J' + damp) y = miss; each way turns by its column . y
    const m = [0, 1, 2].map(r => [0, 1, 2].map(c => cols.reduce((sum, col) => sum + col[r] * col[c], 0) + (r === c ? damp : 0)));
    const y = solve3(m, miss);
    ways.forEach(([i], n) => {
      const amount = dot(cols[n], y) * EASE[i < 0 ? -i : (i / 3) | 0];
      if (i >= 0) by[i] += amount;
      else for (let q = 0; q < 3; q++) by[-i * 3 + q] += hinge![q] * amount;
    });
    for (let k = 0; k < 3; k++) {
      const angle = Math.hypot(by[k * 3], by[k * 3 + 1], by[k * 3 + 2]), most = (LIMIT[k] * Math.PI) / 180;
      if (angle > most) for (let q = 0; q < 3; q++) by[k * 3 + q] *= most / angle;
    }
  }
  return bend(joints, by);
}

function solve3(m: number[][], v: Vec) {
  const det = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m);
  return [0, 1, 2].map(c => det(m.map((row, r) => row.map((x, k) => (k === c ? v[r] : x)))) / d);
}

/** Which two bones each splat goes with, and how much with the first: bones in the low two bytes, the share (0..255) in the third. */
export function skin(rig: Rig, places: Float32Array) {
  const out = new Uint32Array(places.length / 3);
  const word = (a: number, b: number, share: number) => a | (b << 8) | (Math.round(Math.max(0, Math.min(1, share)) * 255) << 16);
  for (let i = 0; i < out.length; i++) {
    const p = [places[i * 3], places[i * 3 + 1], places[i * 3 + 2]];
    let best = Infinity, bone = 0, other = 0, share = 1;
    for (const side of SIDES) {
      const { joints, radius, blend = 0.008 } = rig.thumbs[side];
      for (let k = 0; k < 3; k++) {
        const a = joints[k], b = joints[k + 1], ab = sub(b, a), long = Math.hypot(...ab), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (long * long)));
        const off = Math.hypot(...sub(p, add(a, ab, t))), reach = radius[k] + (radius[k + 1] - radius[k]) * t;
        // (measured against how thick the thumb is there, so a thin tip is not taken by a thick root beside it)
        if (off > reach || off / reach >= best) continue;
        best = off / reach;
        const me = FIRST[side] + k, along = t * long, left = long - along;
        bone = me;
        // near the joint it starts from: partly with the bone before (for the first, the hand that stands still)
        if (along < blend) { other = k ? me - 1 : 0; share = 0.5 + 0.5 * (along / blend); }
        // near the joint it ends at: partly with the bone after
        else if (k < 2 && left < blend) { other = me + 1; share = 0.5 + 0.5 * (left / blend); }
        else { other = me; share = 1; }
      }
    }
    out[i] = word(bone, other, share);
  }
  return out;
}

export class Hands {
  readonly splat: Splat;
  private rig: Rig;
  private skins = new Uint32Array(0);
  private order = new Uint32Array(0);
  /** The splats that stand still, the farthest first, and those of the thumbs; how far each is from the camera. */
  private still = new Uint32Array(0);
  private moving = new Uint32Array(0);
  private depth = new Float32Array(0);
  private thumbs = new Uint32Array(0);
  private keys = new Uint16Array(0);
  private starts = new Uint32Array(65536);
  /** Where the camera is, and its back (it looks the other way): in front of the phone's middle, as far as the rig says. */
  private camera: { eye: Vec; back: Vec };
  private posed = "";
  private sizes = "";
  /** The phone, and the way it faces (towards the camera), in the scan's coordinates. */
  private phone: { origin: Vec; right: Vec; down: Vec; front: Vec; unit: number };

  constructor(readonly canvas: OffscreenCanvas, rig: Rig) {
    this.splat = new Splat(canvas, { bones: true, clear: true });
    // everything into the scan's coordinates
    const thumb = (t: Thumb): Thumb => ({ ...t, joints: t.joints.map(flip), hinge: t.hinge && flip(t.hinge) });
    this.rig = { ...rig, phone: { origin: flip(rig.phone.origin), right: flip(rig.phone.right), down: flip(rig.phone.down) }, thumbs: { left: thumb(rig.thumbs.left), right: thumb(rig.thumbs.right) } };
    const { origin, right, down } = this.rig.phone;
    this.phone = { origin, right, down, front: norm(cross(down, right)), unit: Math.hypot(...right) };
    this.camera = { eye: add(this.on([97.5, 45]), this.phone.front, this.rig.distance), back: this.phone.front };
  }

  async load(src: string) {
    await this.splat.load(src, places => (this.skins = skin(this.rig, places)));
    const n = this.splat.count, places = this.splat.positions, { origin, right, down, front, unit } = this.phone, shown: number[] = [];
    // The screen is cut out (it was green), so the room is seen through it: not what is behind its glass, inside the phone or behind it
    // (its back, the fingers), which the phone hid in the photographs.
    for (let i = 0; i < n; i++) {
      const p = sub([places[i * 3], places[i * 3 + 1], places[i * 3 + 2]], origin);
      const u = dot(p, right) / (unit * unit), v = dot(p, down) / (unit * unit), w = dot(p, front) / unit;
      if (!(w < -0.8 && u > SCREEN[0] && u < SCREEN[2] && v > SCREEN[1] && v < SCREEN[3])) shown.push(i);
    }
    const { eye, back } = this.camera, depth = (this.depth = new Float32Array(n)), still: number[] = [], moving: number[] = [];
    for (const i of shown) {
      depth[i] = -dot(sub([places[i * 3], places[i * 3 + 1], places[i * 3 + 2]], eye), back);
      (this.skins[i] & 0xffff ? moving : still).push(i);
    }
    this.still = Uint32Array.from(still.sort((p, q) => depth[q] - depth[p]));
    this.moving = Uint32Array.from(moving);
    this.thumbs = new Uint32Array(moving.length);
    this.keys = new Uint16Array(moving.length);
    this.order = new Uint32Array(shown.length);
  }

  /** A point on the phone, in phone units: across, down, and off the glass towards the camera. */
  private on([u, v, off = 0]: Vec) {
    const { origin, right, down, front, unit } = this.phone;
    return add(add(add(origin, right, u), down, v), front, off * unit);
  }

  /** Turns each thumb's bones until its tip is where the page says, and moves the bones (Splat.bones). */
  private pose(pose: Pose) {
    const bones = this.splat.bones!;
    for (const side of SIDES) {
      const { joints, hinge } = this.rig.thumbs[side], first = FIRST[side];
      // From the thumb as photographed, each frame afresh, so it never drifts: where its tip is to be, as far off the glass as it was.
      const rested = dot(sub(joints[3], this.phone.origin), this.phone.front) / this.phone.unit;
      const [u, v, lift = 0] = pose[side], [pu, pv] = this.rig.photographed[side];
      // (where it cannot reach, it goes as far that way as it can, along the glass rather than into it)
      const long = 0.97 * [0, 1, 2].reduce((sum, k) => sum + Math.hypot(...sub(joints[k + 1], joints[k])), 0);
      const aim = (t: number) => add(this.on([(u - pu) * t, (v - pv) * t, rested + lift]), sub(joints[3], this.on([0, 0, rested])));
      let far = 1;
      if (Math.hypot(...sub(aim(1), joints[0])) > long) {
        let near = 0;
        for (let i = 0; i < 14; i++) { const mid = (near + far) / 2; if (Math.hypot(...sub(aim(mid), joints[0])) > long) far = mid; else near = mid; }
        far = near;
      }
      const target = aim(far);
      const { turns, at } = reach(joints, target, hinge);
      const moves = turns.map((m, k) => sub(at[k], apply(m, joints[k])));
      for (let b = 0; b < 3; b++) {
        const m = turns[b], t = moves[b], o = (first + b) * 16;
        // (4 by 4, by columns)
        bones.set([m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, t[0], t[1], t[2], 1], o);
      }
    }
  }

  /** The splats in order, the farthest from the camera first, as the bones have them now. The camera never moves, so the splats that
      stand still are put in order once (load), and only the thumbs' each time, then the two are merged. */
  private sort() {
    const places = this.splat.positions, bones = this.splat.bones!, moving = this.moving, n = moving.length, depth = this.depth;
    const { eye, back } = this.camera, keys = this.keys, starts = this.starts, thumbs = this.thumbs;
    let near = Infinity, far = -Infinity;
    for (let j = 0; j < n; j++) {
      const i = moving[j], s = this.skins[i], a = (s & 255) * 16, b = ((s >> 8) & 255) * 16, share = ((s >> 16) & 255) / 255;
      const x = places[i * 3], y = places[i * 3 + 1], z = places[i * 3 + 2];
      let d = 0;
      for (let m = 0; m < 3; m++) {
        const pa = bones[a + m] * x + bones[a + 4 + m] * y + bones[a + 8 + m] * z + bones[a + 12 + m];
        const pb = bones[b + m] * x + bones[b + 4 + m] * y + bones[b + 8 + m] * z + bones[b + 12 + m];
        d -= (pa * share + pb * (1 - share) - eye[m]) * back[m];
      }
      depth[i] = d;
      if (d < near) near = d;
      if (d > far) far = d;
    }
    // the thumbs by how far they are, in 65536 steps (a counting sort), the farthest first
    const step = 65535 / Math.max(1e-9, far - near);
    starts.fill(0);
    for (let j = 0; j < n; j++) starts[(keys[j] = 65535 - (((depth[moving[j]] - near) * step) | 0))]++;
    for (let k = 0, sum = 0; k < 65536; k++) { const here = starts[k]; starts[k] = sum; sum += here; }
    for (let j = 0; j < n; j++) thumbs[starts[keys[j]]++] = moving[j];
    const still = this.still, order = this.order;
    let i = 0, j = 0, k = 0;
    while (i < still.length || j < thumbs.length) {
      order[k++] = j >= thumbs.length || (i < still.length && depth[still[i]] >= depth[thumbs[j]]) ? still[i++] : thumbs[j++];
    }
    this.splat.sorted(0, order, k);
  }

  /** Draws the hands into their canvas, w by h pixels, which covers box (phone units) on the page. Only when something has changed. */
  draw({ w, h, box, pose }: Held) {
    const posed = JSON.stringify(pose), sizes = [w, h, ...box].join();
    if (!this.splat.count || !w || !h || (posed === this.posed && sizes === this.sizes)) return false;
    this.posed = posed;
    this.sizes = sizes;
    const { right, down, front, unit } = this.phone, [left, top, end, bottom] = box;
    const { eye } = this.camera, across = w / (end - left);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.pose(pose);
    this.sort();
    // One phone unit on the glass is as many pixels as the box gives it, and the phone's middle is where it is in the box.
    const seen: Seen = {
      eye, basis: [norm(right), norm(down).map(v => -v), front], focal: (across / unit) * this.rig.distance,
      centre: [(97.5 - (left + end) / 2) * across, -(45 - (top + bottom) / 2) * across],
    };
    this.splat.gl.viewport(0, 0, w, h);
    this.splat.gl.clear(this.splat.gl.COLOR_BUFFER_BIT);
    this.splat.splatsFrom(seen, w, h);
    return true;
  }
}
