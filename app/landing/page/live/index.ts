// One live 3D scan of the flat in place of every film on the page, in the preview (/landing/page; ?films shows the films). It is drawn
// once, by a worker (draw.ts), and shown in a window in each place that had a film:
//   the hero, by its own clock, with its photographs laid over it as before
//   the buyer's phone and the frame of the tour under it, which look the same way
//   the phone of the photo steps: while the photographs are taken it shows what the camera sees; the last one stays on it, comes to the
//   middle with it, and turns into the room it shows, and the camera walks on from where it was taken; then the laptop beside it too
// Everywhere else the camera goes where the film's did, so a film can be taken over in the middle of it, unseen.
// Where this would be slow, or cannot be done, the films play as before.
// With ?hands=<name> the hands that hold the hero's phone are a splat too (public/landing/hands/<name>.sog and .json, live/held.ts),
// their thumbs moved as ../hands.ts moves the drawn ones; until it is ready, or if it cannot be, the drawn hands stay.
import { LENGTH } from "@/app/new4/luxe/hero-loop";
import { HOLD, type Thumbs } from "../hands";
import { lookAt } from "../swipe";
import type { LiveView } from "@/components/ScanStory";
import type { Runs, Said, Shown, Start } from "./draw";
import type { View } from "./splat";
import { filmFocal, heroFocal, last, photoFocal, roundAt, shotAt, shots, tourFocal, trial, walkAt } from "./walk";

/** The scan, by how many splats it has (public/home2, made with splat-transform from scene.ply). */
const scans = { computer: "/home2/scene.sog", phone: "/home2/scene-phone.sog" };
/** Pixels drawn for each CSS pixel, at most. More is not seen while it moves. The hands cover a large part of the hero, and are soft. */
const density = 1.5, handsDensity = 1.25;

/** Seconds after the phone sets off with the photograph: the camera leaves, and the photograph turns into the room. */
const LEAVES = 0.45, TURNS = [0.4, 1.3];
/** Going back up, the photograph comes over the room again in this many seconds. */
const BACK = 0.35;
/** Seconds in which the live picture comes over a film that is being looked at. */
const OVER = 0.5;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };

type Page = Window & { __live?: { runs?: Runs; state: string; views?: Shown[]; clock?: number; hero?: number; hands?: string } };
type Host = HTMLElement & { __live?: LiveView };
type Stage = HTMLElement & { __thumbs?: Thumbs };

/** A place that shows the scan: the film it had there, where it has one of its own, and the window over it. */
type Place = { film: HTMLVideoElement | null; box: HTMLElement; canvas: HTMLCanvasElement; w: number; h: number; seen: boolean };
const HERO = 0, PHONE = 1, TOUR = 2, STEPS = 3, LAPTOP = 4;
/** Each place's camera. Two that are the same look the same way. */
const camera = [0, 1, 1, 2, 2];

/** hands: the name of a hands splat to hold the hero phone with, if any (?hands=<name> on the preview). */
export function liveTour(page: Window, handsName: string | null = null) {
  const doc = page.document, told: NonNullable<Page["__live"]> = { state: "waiting" };
  (page as Page).__live = told;
  const device = (page.navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number });
  if (!("OffscreenCanvas" in page) || device.connection?.saveData || (device.deviceMemory ?? 8) < 4) { told.state = "film: not for this device"; return; }

  let host: Host | null = null, places: Place[] = [], drawing: Worker | null = null, sorting: Worker | null = null, gone = false, raf = 0;
  const still = page.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let hero = 0, round = 0, clock = 0, over = 0, stepsFrame = 0, lastFrame = 0, sent = "";
  /** What the photo steps show now, as components/ScanStory last told. */
  let steps: View | null = null, laptop = false;
  /** The hands' own canvas, and its size in CSS pixels. */
  let held: { canvas: HTMLCanvasElement; stage: Stage; w: number; h: number } | null = null;

  const sizes = new (page as Window & typeof globalThis).ResizeObserver(() => {
    for (const place of places) { place.w = place.box.clientWidth; place.h = place.box.clientHeight; }
    if (held) { held.w = held.canvas.clientWidth; held.h = held.canvas.clientHeight; }
  });
  const watch = new (page as Window & typeof globalThis).IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) for (const place of places) if (place.box === target) place.seen = isIntersecting;
  });

  /** The films give way: they stand still, whoever asks them to play, and the hero's tells the live clock (HeroLoop and ../photos.ts
      place everything over the picture by it). */
  const quiet = () => {
    for (const { film } of places) {
      if (!film) continue;
      film.pause();
      film.play = () => Promise.resolve();
      // (nor is one fetched that has not been yet)
      Object.defineProperty(film, "preload", { configurable: true, get: () => "auto", set: () => {} });
    }
    Object.defineProperty(places[HERO].film, "currentTime", { configurable: true, get: () => hero });
  };
  const loud = () => {
    for (const { film, seen } of places) {
      if (!film || !Object.hasOwn(film, "play")) continue;
      const first = film === places[HERO].film, own = film as Partial<HTMLVideoElement>;
      delete own.play;
      delete own.preload;
      if (first) { delete own.currentTime; film.currentTime = hero; }
      if (!still && (first || seen)) { film.preload = "auto"; film.play().catch(() => {}); }
    }
  };

  const stop = (why: string) => {
    told.state = `film: ${why}`;
    page.cancelAnimationFrame(raf);
    if (host) delete host.__live;
    loud();
    sizes.disconnect();
    watch.disconnect();
    for (const { canvas } of places) canvas.remove();
    places = [];
    held?.canvas.remove();
    held?.stage.removeAttribute("data-held");
    held = null;
    drawing?.terminate();
    sorting?.terminate();
    drawing = sorting = null;
  };

  /** The walk where the clock has brought it. It opens out from what the photograph saw to what the tour sees. */
  const walking = (w: number, h: number, p: number) => {
    // On the way to the laptop's side (as components/ScanStory moves the phone there) it comes to see as the laptop does.
    const near = photoFocal(w, h, last.lens), wide = tourFocal(w, h) * (filmFocal(w, h) / tourFocal(w, h)) ** ease((p * 3 - 1.6) / 0.4);
    return { at: walkAt(Math.max(0, clock - LEAVES)), w, h, focal: near * (wide / near) ** ease((clock - LEAVES) / 2.5) };
  };

  /** Told by ScanStory once a frame: how much of the photographs has been taken (0..1), how far the steps are (0..1), and the view's size. */
  const onSteps: LiveView = ({ seen, now, played, p, w, h }) => {
    const passed = Math.min(0.1, (now - stepsFrame) / 1000), b = clamp(p * 3 - 1);
    stepsFrame = now;
    laptop = seen && p > 2 / 3;
    if (!seen || !w || !h) { clock = over = 0; steps = null; return; }
    const s = Math.min(shots.length - 1e-6, (played / 0.94) * shots.length), kept = s >= shots.length - 1 + 0.62;
    if (b > 0 && kept) {
      // The walk goes by the clock, not the scroll, and goes on beside the laptop.
      if (!still) clock += passed;
      over = 1 - ease((clock - TURNS[0]) / (TURNS[1] - TURNS[0]));
      steps = { ...walking(w, h, p), photo: over };
    } else if (clock > 0 && kept) {
      // Come back up: the photograph lies over the room it was left in, and from then on it is the photograph again.
      over = Math.min(1, over + passed / BACK);
      steps = { ...walking(w, h, p), photo: over, over: { at: last.at, focal: photoFocal(w, h, last.lens) } };
      if (over === 1) clock = 0;
    } else {
      clock = 0;
      // The shutter's flash is at its whitest as the photograph takes the place of what the camera saw.
      over = kept ? 1 : 0;
      const { at, lens } = shotAt(s);
      steps = { at, w, h, focal: photoFocal(w, h, lens), photo: over };
    }
    told.clock = clock;
  };

  const frame = (now: number) => {
    raf = page.requestAnimationFrame(frame);
    const passed = still ? 0 : Math.min(0.1, (now - lastFrame) / 1000), views: Shown[] = [];
    lastFrame = now;
    const show = (window: number, view: View) => { if (view.w && view.h) views.push({ ...view, window, camera: camera[window] }); };
    const { w, h, seen } = places[HERO];
    if (seen) {
      hero = (hero + passed) % LENGTH;
      show(HERO, { at: lookAt(hero), w, h, focal: heroFocal(w, h), photo: 0 });
    }
    // (while the tour itself is open in its frame, that is what is seen there)
    const inside = places[TOUR].box.dataset.phase === "walking", showings = [PHONE, TOUR].filter(i => places[i].seen && !(i === TOUR && inside));
    if (showings.length) round = (round + passed) % 34;
    for (const i of showings) show(i, { at: roundAt(round), w: places[i].w, h: places[i].h, focal: filmFocal(places[i].w, places[i].h), photo: 0 });
    places[TOUR].canvas.style.display = inside ? "none" : "";
    if (steps) {
      show(STEPS, steps);
      if (laptop) show(LAPTOP, { ...steps, w: places[LAPTOP].w, h: places[LAPTOP].h, focal: filmFocal(places[LAPTOP].w, places[LAPTOP].h) });
    }
    told.views = views;
    told.hero = hero;
    // the hands, where the drawn thumbs are (../hands.ts)
    const thumbs = held?.stage.__thumbs, scale = Math.min(page.devicePixelRatio || 1, handsDensity);
    const hands = held && seen && thumbs ? { w: Math.round(held.w * scale), h: Math.round(held.h * scale), box: HOLD, pose: thumbs } : undefined;
    const key = JSON.stringify([views, hands]);
    if (key !== sent) drawing?.postMessage({ views, held: hands });
    sent = key;
  };

  const begin = (section: Host) => {
    const boxes = [".lx-loop", ".lx-phone-screen", ".lx-demo-frame", ".sc-screen:not(.sc-laptop) .sc-view", ".sc-laptop .sc-view"].map(path => doc.querySelector<HTMLElement>(path));
    if (!boxes.every(box => box !== null)) return;
    host = section;
    places = boxes.map((box, i) => {
      const canvas = doc.createElement("canvas"), film = i < STEPS ? box.querySelector("video") : null;
      canvas.ariaHidden = "true";
      canvas.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;pointer-events:none;${i === TOUR ? "z-index:1;" : ""}`;
      // (the steps' phone gives what is on it its size and angle by its stylesheet)
      if (i === STEPS) canvas.style.cssText = "opacity:0";
      if (film) film.after(canvas); else box.append(canvas);
      return { film, box, canvas, w: box.clientWidth, h: box.clientHeight, seen: false };
    });
    for (const { box } of places) { sizes.observe(box); watch.observe(box); }
    const phone = page.innerWidth <= 860 || page.matchMedia("(pointer: coarse)").matches;
    drawing = new Worker(new URL("./draw.ts", import.meta.url), { type: "module" });
    sorting = new Worker(new URL("./sort.ts", import.meta.url), { type: "module" });
    const stage = doc.querySelector<Stage>(".lx-hero-stage"), hold = stage?.querySelector(".lx-hold");
    if (handsName && /^[\w-]+$/.test(handsName) && stage && hold) {
      const canvas = doc.createElement("canvas");
      canvas.className = "lx-held";
      canvas.ariaHidden = "true";
      hold.after(canvas);
      held = { canvas, stage, w: canvas.clientWidth, h: canvas.clientHeight };
      sizes.observe(canvas);
    }
    const between = new MessageChannel(), windows = places.map(({ canvas }) => canvas.transferControlToOffscreen());
    const hands = held && { canvas: held.canvas.transferControlToOffscreen(), scan: new URL(`/landing/hands/${handsName}.sog`, page.location.href).href, rig: new URL(`/landing/hands/${handsName}.json`, page.location.href).href };
    sorting.postMessage({ port: between.port2 }, [between.port2]);
    const start: Start = {
      windows, port: between.port1, photo: { ...last, src: new URL(last.src, page.location.href).href },
      scan: new URL(phone ? scans.phone : scans.computer, page.location.href).href, light: phone ? undefined : new URL(scans.phone, page.location.href).href, density: Math.min(page.devicePixelRatio || 1, density),
      // the hero is the largest
      trial: trial(page.innerWidth, page.innerHeight),
      held: hands ?? undefined,
    };
    told.state = "loading";
    drawing.onerror = e => stop(e.message || "the worker did not start");
    sorting.onerror = drawing.onerror;
    drawing.onmessage = ({ data }: MessageEvent<Said>) => {
      if (data.failed) return stop(data.failed);
      if (data.runs) told.runs = data.runs;
      if (data.hands) {
        told.hands = data.hands;
        if (data.hands === "ready") held?.stage.setAttribute("data-held", "");
        else { held?.canvas.remove(); held = null; }
      }
      if (data.ready) takeOver();
    };
    drawing.postMessage({ start }, [...windows, between.port1, ...(hands ? [hands.canvas] : [])]);
  };

  /** From each film at the moment it has come to. */
  const takeOver = () => {
    told.state = "live";
    hero = still ? 0.5 : (places[HERO].film?.currentTime ?? 0) % LENGTH;
    round = (places[TOUR].film?.currentTime ?? 0) % 34;
    lastFrame = page.performance.now();
    quiet();
    raf = page.requestAnimationFrame(frame);
    // (shown a moment later, once the first picture is there)
    page.setTimeout(() => {
      for (const { canvas, film } of places) if (film) { canvas.style.transition = `opacity ${OVER}s`; canvas.style.opacity = "1"; }
    }, 150);
  };

  const timer = page.setInterval(() => {
    const section = doc.querySelector<Host>(".lx[data-ready] .lx-chapters[data-glide]");
    if (gone || !section) return;
    if (!host) return begin(section);
    if (told.state !== "live" || host.__live) return;
    // The steps' films tell another story than the live picture, so there it is only taken over while nobody sees it.
    const { top, bottom } = section.getBoundingClientRect();
    if (top < page.innerHeight && bottom > 0) return;
    places[STEPS].canvas.style.opacity = places[LAPTOP].canvas.style.opacity = "1";
    host.__live = onSteps;
  }, 200);

  return () => {
    gone = true;
    page.clearInterval(timer);
    stop("left");
  };
}
