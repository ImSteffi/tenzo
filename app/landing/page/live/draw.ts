// The worker that draws the live tour. There is one scan and one drawing of it for the whole page, and a window (a canvas) for every place
// that shows it. The page says what is to be seen in which (Shown), and it is drawn at the next frame.
import { Hands, type Held, type Rig } from "./held";
import { CAMERAS, Splat, axes, type Photo, type Place, type View } from "./splat";

/** What one window shows. Windows with the same camera (0..2, see splat.ts) look from the same place the same way, so they share its order. */
export type Shown = View & { window: number; camera: number };
/** held: the hands that hold the hero's phone, a splat of their own on a canvas of their own (live/held.ts), if there are any. */
export type Start = { windows: OffscreenCanvas[]; port: MessagePort; scan: string; light?: string; photo: Photo; density: number; trial: View[]; held?: { canvas: OffscreenCanvas; scan: string; rig: string } };
/** What the page hears: how it runs (said once a second), that it is ready, or that it cannot be done here. */
export type Said = { ready?: true; failed?: string; runs?: Runs; hands?: string };
/** hands: the most the hands took in a frame to pose, sort and draw (ms, not waiting for the graphics card). */
export type Runs = { fps: number; slowest: number; sort: number; scale: number; splats: number; windows: number; hands?: number };

const say = (said: Said) => postMessage(said);
/** Drawn less finely, one step at a time, where the frames come too slowly (ms). Too slow even then: a film is better. */
const finer = [1, 0.8, 0.62, 0.48], slow = 21, tooSlow = 45;
/** The most one frame may take to draw in the trial (ms). One that takes longer than the last ends the trial at once, as the page is held up too. */
const budget = 11, hopeless = 28, never = 150;

/** The most pixels one picture has before that: the hero fills the screen, and its film was 1280 by 720. */
const most = 2.4e6;

let splat: Splat, views: Shown[] = [], dirty = false, density = 1, step = 0, out: Uint32Array<ArrayBuffer>[] = [], port: MessagePort;
let sorting = false, sortTook = 0, next = 0, hands: Hands | null = null, held: Held | null = null, handsTook = 0;
const pens: OffscreenCanvasRenderingContext2D[] = [];
/** For each camera: what its order was last asked for, where that was, whether it has come, and where the camera was a frame ago. */
const cameras = Array.from({ length: CAMERAS }, () => ({ key: "", at: null as Place | null, asked: null as Place | null, before: null as Place | null, count: 0 }));
const scale = ({ w, h }: View) => Math.min(density, Math.sqrt(most / (w * h))) * finer[step];
const angle = (a: Place, b: Place) => Math.abs(((((b[3] - a[3]) % 360) + 540) % 360) - 180) + Math.abs(b[4] - a[4]);
const apart = (a: Place, b: Place) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Asks for a new order for one camera that has moved since its last, each in turn. */
function sort() {
  if (sorting || !out.length) return;
  for (let i = 0; i < CAMERAS; i++) {
    const camera = (next + i) % CAMERAS, mine = cameras[camera], seen = views.filter(v => v.camera === camera && v.photo < 1);
    if (!seen.length) continue;
    const { at } = seen[0], x = Math.max(...seen.map(v => v.w / 2 / v.focal)), y = Math.max(...seen.map(v => v.h / 2 / v.focal));
    const key = [...at.map(v => v.toFixed(3)), x.toFixed(2), y.toFixed(2)].join();
    if (key === mine.key) continue;
    // a little more than is seen, as the camera moves on while it is sorted, and much more while it turns fast
    const room = 0.12 + Math.min(1.5, mine.before ? angle(mine.before, at) * 0.06 : 0), [right, up, back] = axes(at), buffer = out.pop()!;
    mine.key = key;
    mine.asked = at;
    next = camera + 1;
    sorting = true;
    port.postMessage({ look: { eye: at.slice(0, 3), right, up, back, x: x + room, y: y + room }, camera, out: buffer }, [buffer.buffer]);
    return;
  }
}

let heard: (() => void) | null = null;
function onSorted({ data }: MessageEvent<{ out: Uint32Array<ArrayBuffer>; camera: number; count: number; took: number }>) {
  const mine = cameras[data.camera];
  splat.sorted(data.camera, data.out, data.count);
  mine.count = data.count;
  mine.at = mine.asked;
  sortTook = data.took;
  out.push(data.out);
  sorting = false;
  dirty = true;
  heard?.();
}

/** Draws what every window shows, and hands each its picture. */
function drawAll() {
  for (const view of views) {
    const mine = cameras[view.camera], pen = pens[view.window];
    // Put somewhere else altogether, the window keeps the picture it has until there is an order for the new one.
    if (view.photo < 1 && (!mine.at || angle(mine.at, view.at) > 40 || apart(mine.at, view.at) > 1.5)) continue;
    const [wide, tall] = splat.draw(view, scale(view), view.camera);
    if (pen.canvas.width !== wide) pen.canvas.width = wide;
    if (pen.canvas.height !== tall) pen.canvas.height = tall;
    pen.drawImage(splat.canvas, 0, splat.canvas.height - tall, wide, tall, 0, 0, wide, tall);
  }
  for (const view of views) cameras[view.camera].before = view.at;
}

/** Draws a few views for nobody to see, to know what one costs here. Spread out, so the page does not feel it. */
async function tryOut(trials: View[]) {
  const gl = splat.gl, one = new Uint8Array(4);
  for (;;) {
    const took: number[] = [];
    for (const trial of trials) {
      views = [{ ...trial, window: 0, camera: 0 }];
      const done = new Promise<void>(resolve => { heard = resolve; });
      sort();
      if (sorting) await done;
      heard = null;
      for (let i = 0; i < 2; i++) {
        const from = performance.now();
        splat.draw(trial, scale(trial));
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // (waits until it has really been drawn)
        if (i) took.push(performance.now() - from);
        if (took[took.length - 1] > never) return false;
        await new Promise(resolve => setTimeout(resolve, 60));
      }
    }
    const cost = took.sort((a, b) => a - b)[took.length >> 1];
    if (cost <= budget) return true;
    if (step === finer.length - 1) return cost < hopeless;
    step++;
  }
}

function run() {
  let last = 0, gaps: number[] = [], recent: number[] = [], told = 0;
  const middle = (list: number[]) => list.length ? [...list].sort((a, b) => a - b)[list.length >> 1] : 0;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - told > 1000) {
      if (gaps.length > 5) say({ runs: { fps: 1000 / (gaps.reduce((a, b) => a + b) / gaps.length), slowest: Math.max(...gaps), sort: sortTook, scale: views.length ? scale(views[0]) : 0, splats: views.length ? cameras[views[0].camera].count : 0, windows: views.length, hands: hands ? handsTook : undefined } });
      told = now;
      gaps = [];
      handsTook = 0;
    }
    if (hands && held) {
      const from = performance.now();
      if (hands.draw(held)) handsTook = Math.max(handsTook, performance.now() - from);
    }
    if (!dirty || !views.length) { last = 0; return; }
    dirty = false;
    sort();
    drawAll();
    const gap = now - last;
    if (last && gap < 400) {
      gaps.push(gap);
      recent.push(gap);
      if (recent.length >= 40) {
        const usual = middle(recent);
        recent = [];
        if (usual > slow && step < finer.length - 1) step++;
        else if (usual > tooSlow) say({ failed: "too slow" });
      }
    }
    last = now;
  };
  requestAnimationFrame(frame);
}

/** The hands, once the room is drawn: if they cannot be, the page keeps its drawn ones. */
async function holding({ canvas, scan, rig: rigAt }: NonNullable<Start["held"]>) {
  try {
    const rig = await fetch(rigAt).then(r => { if (!r.ok) throw new Error(`${rigAt}: ${r.status}`); return r.json() as Promise<Rig>; });
    const mine = new Hands(canvas, rig);
    await mine.load(scan);
    hands = mine;
    say({ hands: "ready" });
  } catch (error) {
    say({ hands: `failed: ${error}` });
  }
}

addEventListener("message", async ({ data }: MessageEvent<{ start?: Start; views?: Shown[]; held?: Held }>) => {
  if (data.views) { views = data.views; held = data.held ?? null; dirty = true; return; }
  if (!data.start) return;
  try {
    const { windows, scan, light, photo, trial } = data.start, canvas = new OffscreenCanvas(16, 16);
    density = data.start.density;
    port = data.start.port;
    splat = new Splat(canvas);
    for (const window of windows) pens.push(window.getContext("2d", { alpha: false })!);
    canvas.addEventListener("webglcontextlost", () => say({ failed: "context lost" }));
    port.onmessage = onSorted;
    /** Whether this scan is drawn fast enough here. */
    const suits = async (src: string) => {
      await splat.load(src);
      out = [new Uint32Array(splat.count), new Uint32Array(splat.count)];
      for (const mine of cameras) Object.assign(mine, { key: "", at: null, count: 0 });
      port.postMessage({ places: splat.positions }, [splat.positions.buffer as ArrayBuffer]);
      step = 0;
      return tryOut(trial);
    };
    await splat.loadPhoto(photo);
    // Fewer splats, drawn finely, look better than all of them drawn coarsely.
    let good = await suits(scan);
    if (light && (!good || step > 1)) good = await suits(light);
    if (!good) return say({ failed: "too slow" });
    views = [];
    run();
    say({ ready: true });
    if (data.start.held) void holding(data.start.held);
  } catch (error) {
    say({ failed: String(error) });
  }
});
