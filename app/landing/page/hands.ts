// The hero, tried out only in the preview: the film plays on the screen of a phone held on its side by two hands, on the right,
// and the title stands on the left (on a phone the phone stands above it). While the photographs are taken the screen shows a
// camera, and the right thumb presses its shutter at each click; while the home is looked round it shows the 3D tour's stick
// (as SplatStage draws it), and the right thumb moves it the way the view turns.
// The film's own box becomes the screen, so HeroLoop and the live picture lay themselves out in it as before.
// The phone is drawn in units of 195 by 90 (its width is --pw, one unit --u).
import { heroAt, LENGTH, LOOK, PHOTOS, SHUTTER } from "@/app/new4/luxe/hero-loop";
import { stroke } from "./swipe";

const body = "M12 0 H183 A12 12 0 0 1 195 12 V78 A12 12 0 0 1 183 90 H12 A12 12 0 0 1 0 78 V12 A12 12 0 0 1 12 0 Z";
/** The hand behind the phone's left end; the right one is it mirrored. */
const back = `
  <path fill="url(#lx-skin-back)" d="M-70 420 C-56 320 -36 220 -26 130 C-22 84 -20 44 -10 22 C-4 10 8 8 14 16 L30 40 L30 120 C22 170 4 260 -14 420 Z"/>
  <path fill="none" stroke="#6e3f2d" stroke-opacity=".5" stroke-width=".8" stroke-linecap="round" d="M-18 42 C-14 44 -8 44 -2 42 M-22 64 C-16 66 -8 66 -2 64"/>`;

const drawing = `
<svg class="lx-hold" viewBox="-80 -40 355 470" aria-hidden="true" preserveAspectRatio="xMidYMin meet">
  <defs>
    <linearGradient id="lx-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9b896"/><stop offset="1" stop-color="#b9785a"/></linearGradient>
    <linearGradient id="lx-skin-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b47456"/><stop offset="1" stop-color="#7d4a36"/></linearGradient>
    <linearGradient id="lx-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d44"/><stop offset=".1" stop-color="#16171b"/><stop offset=".9" stop-color="#16171b"/><stop offset="1" stop-color="#3a3d44"/></linearGradient>
    <clipPath id="lx-off-phone"><path clip-rule="evenodd" d="M-300 -300 H500 V600 H-300 Z ${body}"/></clipPath>
  </defs>
  <g clip-path="url(#lx-off-phone)">${back}<g transform="translate(195 0) scale(-1 1)">${back}</g></g>
  <path fill="url(#lx-body)" fill-rule="evenodd" d="${body} M12.5 3.5 H182.5 A9 9 0 0 1 191.5 12.5 V77.5 A9 9 0 0 1 182.5 86.5 H12.5 A9 9 0 0 1 3.5 77.5 V12.5 A9 9 0 0 1 12.5 3.5 Z"/>
  <path fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".5" d="M12 .4 H183 A11.6 11.6 0 0 1 194.6 12 V78 A11.6 11.6 0 0 1 183 89.6 H12 A11.6 11.6 0 0 1 .4 78 V12 A11.6 11.6 0 0 1 12 .4 Z"/>
  <rect x="7" y="36" width="5.4" height="18" rx="2.7" fill="#050506"/>
  <rect x="40" y="-1.2" width="16" height="1.2" rx=".6" fill="#2a2c31"/><rect x="140" y="-1.2" width="10" height="1.2" rx=".6" fill="#2a2c31"/>
  <g class="lx-thumb" data-side="left"><path fill="url(#lx-skin)"/><circle fill="#f3d2bf" opacity=".7"/></g>
  <g class="lx-thumb" data-side="right"><path fill="url(#lx-skin)"/><circle fill="#f3d2bf" opacity=".7"/></g>
</svg>`;

/** The real hands: an AI film of two hands holding a phone, shot on the page's own night colour (concepts/hand-video, v4: the dark
 * backdrop made see-through softly by its colour, the green screen keyed only inside the screen, the arms fading out downwards; the
 * phone held still, re-timed to the hero clock: the thumb presses the shutter at each SHUTTER, then swipes with each stroke of
 * swipe.ts). It covers phone units -128..306 by -48..192 and its screen lies exactly over the film box, so the film shows through
 * it. VP9 with alpha, and HEVC with alpha for Safari (which shows no alpha in WebM). */
const REAL = [-128, -48, 434, 240];
const real = `<video class="lx-real" muted playsinline loop preload="auto" aria-hidden="true"></video>`;

/** Over the screen: the iPhone camera held on its side (its bar of controls on the right: switch, shutter, last photograph;
 * the zoom beside it; flash and Live on the left), then the 3D tour: its move stick on the left, and a finger's touch. */
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const screen = `
<div class="lx-cam" aria-hidden="true">
  <div class="lx-cam-ui">
    <span class="lx-cam-side"><i>${icon('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5" stroke-dasharray="1.6 2.2"/>')}</i><i>${icon('<path d="M13 3 6 13.5h5L10 21l7-10.5h-5z"/>')}</i></span>
    <span class="lx-zoom"><b>.5</b><b data-on>1×</b><b>2</b></span>
    <span class="lx-cam-bar"><i class="lx-flip">${icon('<path d="M4 9.5A8 8 0 0 1 18.5 7M20 14.5A8 8 0 0 1 5.5 17"/><path d="m18.5 3v4h-4M5.5 21v-4h4"/>')}</i><span class="lx-shutter"></span><span class="lx-last"></span></span>
  </div>
  <div class="lx-stick"><span class="lx-knob"></span></div>
  <span class="lx-touch"></span>
</div>`;

// in phone units: the shutter, the stick's middle and its reach, and where each thumb comes from
const SHUTTER_AT = [180.5, 45], STICK_AT = [36, 58], REACH = 6, LEFT_REST = [12, 72];
/** The right thumb's swipe across the screen as the view turns (right to left to turn right, as on the tour): from, to. */
const SWIPE = [158, 100];
/** Where the real left thumb rests (the film; measured: track.py), so the stick lies under it. The right one presses the shutter in
 * the middle of the bar, where it is drawn anyway. */
const REAL_STICK = [28, 72];
const BASE_LEFT = [-12, 118], BASE_RIGHT = [214, 112];
/** What the hands cover, in phone units: left, top, right, bottom (the drawing's viewBox, and the hands splat's canvas: live/held.ts). */
export const HOLD = [-80, -40, 275, 430];
/** Where each thumb's tip is: across and down the phone, and how far off its glass, in phone units. The hands splat follows it. */
export type Thumbs = { left: number[]; right: number[] };

export const heroPhoneStyle = `
.lx .lx-hero-stage {
  --pw: min(42vw, 820px, (100svh - 260px) * 195 / 90); --ph: calc(var(--pw) * 90 / 195); --u: calc(var(--pw) / 195);
  --pl: calc(100% - var(--gutter) - 22 * var(--u) - var(--pw)); --pt: calc((100svh - var(--ph)) / 2 - 6svh);
  background: radial-gradient(60% 70% at 72% 50%, rgba(194, 255, 61, 0.09), rgba(194, 255, 61, 0) 70%), var(--night);
}
.lx .lx-hero-film, .lx .lx-cam {
  inset: auto; left: calc(var(--pl) + 3.5 * var(--u)); top: calc(var(--pt) + 3.5 * var(--u));
  width: calc(188 * var(--u)); height: calc(83 * var(--u)); border-radius: calc(9 * var(--u)); isolation: isolate;
}
.lx .lx-hero-film .lx-finder { display: none; }
.lx .lx-cam { position: absolute; z-index: 1; overflow: hidden; pointer-events: none; }
.lx .lx-cam-ui, .lx .lx-stick { position: absolute; will-change: opacity; }
.lx .lx-cam-ui { inset: 0; }
.lx .lx-cam-bar { position: absolute; right: 0; top: 0; bottom: 0; width: calc(24 * var(--u)); display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: calc(9 * var(--u)) 0; background: #000; }
.lx .lx-cam-ui svg { display: block; width: 100%; height: 100%; }
.lx .lx-flip { width: calc(8.5 * var(--u)); height: calc(8.5 * var(--u)); padding: calc(1.6 * var(--u)); border-radius: 50%; corner-shape: round; background: rgba(255, 255, 255, 0.14); }
.lx .lx-last { width: calc(9 * var(--u)); height: calc(9 * var(--u)); border-radius: calc(1.6 * var(--u)); background: #222 center / cover; }
.lx .lx-cam-side { position: absolute; left: calc(12 * var(--u)); top: calc(6 * var(--u)); bottom: calc(6 * var(--u)); display: flex; flex-direction: column; justify-content: space-between; }
.lx .lx-cam-side i { width: calc(6.5 * var(--u)); height: calc(6.5 * var(--u)); padding: calc(1 * var(--u)); border-radius: 50%; corner-shape: round; background: rgba(0, 0, 0, 0.35); }
.lx .lx-zoom { position: absolute; right: calc(27 * var(--u)); top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: calc(1.2 * var(--u)); padding: calc(1 * var(--u)); border-radius: 99px; background: rgba(0, 0, 0, 0.3); }
.lx .lx-zoom b { display: grid; place-items: center; width: calc(6.6 * var(--u)); height: calc(6.6 * var(--u)); border-radius: 50%; corner-shape: round; background: rgba(0, 0, 0, 0.45); color: #fff; font: 600 max(6px, calc(2.4 * var(--u)))/1 -apple-system, system-ui, sans-serif; }
.lx .lx-zoom b[data-on] { color: #ffd60a; font-size: max(7px, calc(2.8 * var(--u))); }
.lx .lx-touch { position: absolute; left: 0; top: 0; width: calc(10 * var(--u)); height: calc(10 * var(--u)); margin: calc(-5 * var(--u)) 0 0 calc(-5 * var(--u)); border-radius: 50%; corner-shape: round; background: rgba(255, 255, 255, 0.28); box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.4); opacity: 0; }
.lx .lx-shutter { flex: none; width: calc(15 * var(--u)); aspect-ratio: 1; border-radius: 50%; corner-shape: round; border: calc(1.1 * var(--u)) solid #fff; box-shadow: inset 0 0 0 calc(1 * var(--u)) #000; background: #fff; transition: transform 0.1s; }
.lx .lx-cam[data-tap] .lx-shutter { transform: scale(0.86); }
/* the tour's stick, as SplatStage draws it */
.lx .lx-stick { left: calc(${STICK_AT[0] - 3.5 - 12} * var(--u)); top: calc(${STICK_AT[1] - 3.5 - 12} * var(--u)); width: calc(24 * var(--u)); height: calc(24 * var(--u)); display: grid; place-items: center; border: 2px solid rgba(255, 255, 255, 0.35); border-radius: 50%; corner-shape: round; background: rgba(18, 24, 26, 0.28); box-shadow: 0 8px 24px rgba(18, 24, 26, 0.18); opacity: 0; }
.lx .lx-knob { width: 40%; height: 40%; border-radius: 50%; corner-shape: round; background: rgba(255, 255, 255, 0.92); box-shadow: 0 2px 8px rgba(18, 24, 26, 0.28); }
.lx .lx-hold { position: absolute; z-index: 2; pointer-events: none; left: calc(var(--pl) - 80 * var(--u)); top: calc(var(--pt) - 40 * var(--u)); width: calc(355 * var(--u)); height: auto; overflow: visible; filter: drop-shadow(0 30px 60px rgba(0, 0, 0, 0.5)); }
/* the hands as a splat (live/held.ts), in the same place as the drawing; the drawing goes once they are there */
.lx .lx-held { position: absolute; z-index: 2; pointer-events: none; left: calc(var(--pl) - 80 * var(--u)); top: calc(var(--pt) - 40 * var(--u)); width: calc(355 * var(--u)); height: calc(470 * var(--u)); filter: drop-shadow(0 30px 60px rgba(0, 0, 0, 0.5)); }
.lx .lx-hero-stage:not([data-held]) .lx-held, .lx .lx-hero-stage[data-held] .lx-hold { visibility: hidden; }
/* the real hands (a film) in place of the drawing, once it plays; the splat still wins when asked for */
.lx .lx-real { position: absolute; z-index: 2; pointer-events: none; left: calc(var(--pl) + ${REAL[0]} * var(--u)); top: calc(var(--pt) + ${REAL[1]} * var(--u)); width: calc(${REAL[2]} * var(--u)); height: calc(${REAL[3]} * var(--u)); filter: drop-shadow(0 30px 50px rgba(0, 0, 0, 0.45)); }
.lx .lx-hero-stage:not([data-real]) .lx-real, .lx .lx-hero-stage[data-held] .lx-real, .lx .lx-hero-stage[data-real]:not([data-held]) .lx-hold, .lx .lx-hero-stage[data-real] .lx-touch { visibility: hidden; }
/* the real left thumb rests on the stick */
/* (they sway together about the phone's middle: heroPhone) */
.lx .lx-hero-film, .lx .lx-cam { transform-origin: calc(94 * var(--u)) calc(41.5 * var(--u)); }
.lx .lx-real { transform-origin: calc(${97.5 - REAL[0]} * var(--u)) calc(${45 - REAL[1]} * var(--u)); }
.lx .lx-hero-stage[data-real] .lx-stick { left: calc(${REAL_STICK[0] - 3.5 - 12} * var(--u)); top: calc(${REAL_STICK[1] - 3.5 - 12} * var(--u)); }
.lx .lx-hold, .lx .lx-cam, .lx .lx-held, .lx .lx-real { opacity: 0; transform: translateY(6%); transition: opacity 1.4s var(--ease) 0.3s, transform 1.6s var(--ease) 0.3s; }
.lx[data-ready] .lx-hold, .lx[data-ready] .lx-cam, .lx[data-ready] .lx-held, .lx[data-ready] .lx-real { opacity: 1; transform: none; }
.lx .lx-hero-shade { display: none; }
/* (clear of the back of the left hand) */
.lx .lx-hero-copy { right: calc(100% - var(--pl) + 54 * var(--u)); bottom: auto; top: 50%; transform: translateY(calc(-50% + var(--p, 0) * -14svh)); z-index: 3; }
.lx .lx-hero-stage[data-look] > .lp-photos { opacity: 0; visibility: hidden; transition: opacity 0.4s, visibility 0s 0.4s; }
/* the row of photographs taken, along the bottom of the screen (clear of the left thumb, which rests on its bottom left corner); the preview's own row of buttons (photos.ts) on top of it */
.lx .lx-hero-film .lx-strip, .lx .lx-hero-stage > .lp-photos { top: auto; right: auto; gap: calc(2 * var(--u)); width: calc(78 * var(--u)); }
.lx .lx-hero-film .lx-strip { left: calc(46 * var(--u)); bottom: calc(5 * var(--u)); }
.lx .lx-hero-stage > .lp-photos { left: calc(var(--pl) + 49.5 * var(--u)); bottom: calc(100svh - var(--pt) - var(--ph) + 8.5 * var(--u)); }
.lx .lx-hero-film .lx-slot, .lx .lx-hero-stage > .lp-photos .lx-slot { flex: 1; width: auto; border-radius: calc(1.5 * var(--u)); }
@media (max-width: 860px) {
  .lx .lx-hero-stage { --pw: min(100vw - 2 * var(--gutter), 640px); --pl: calc(50% - var(--pw) / 2); --pt: clamp(84px, 12svh, 120px); background: radial-gradient(80% 50% at 50% 30%, rgba(194, 255, 61, 0.08), rgba(194, 255, 61, 0) 70%), var(--night); }
  .lx .lx-hero-shade { display: block; z-index: 2; background: linear-gradient(180deg, rgba(1, 1, 13, 0) 40%, rgba(1, 1, 13, 0.92) 62%); }
  .lx .lx-hero-copy { left: var(--gutter); right: var(--gutter); top: auto; bottom: clamp(28px, 5svh, 64px); transform: none; }
}
@media (prefers-reduced-motion: reduce) { .lx .lx-hold, .lx .lx-cam, .lx .lx-held, .lx .lx-real { transition: none; transform: none; } }
`;

/** A thumb from its base to its tip: wide at the base, round at the tip, its nail near the tip. */
function thumb(g: Element, [bx, by]: number[], [tx, ty]: number[]) {
  const len = Math.hypot(tx - bx, ty - by), dx = (tx - bx) / len, dy = (ty - by) / len, nx = -dy, ny = dx, w0 = 14, w1 = 7;
  const p = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  g.firstElementChild!.setAttribute("d", `M${p(bx + nx * w0, by + ny * w0)} L${p(tx + nx * w1, ty + ny * w1)} A${w1} ${w1} 0 0 0 ${p(tx - nx * w1, ty - ny * w1)} L${p(bx - nx * w0, by - ny * w0)} A${w0} ${w0} 0 0 0 ${p(bx + nx * w0, by + ny * w0)} Z`);
  const nail = g.lastElementChild!;
  nail.setAttribute("cx", (tx - dx * 2).toFixed(2));
  nail.setAttribute("cy", (ty - dy * 2).toFixed(2));
  nail.setAttribute("r", "3.8");
}

/** Puts the hands, the phone's body and its screen's camera and stick over the film, once, and moves them with the film's clock. */
export function heroPhone(doc: Document) {
  const film = doc.querySelector(".lx-hero-film");
  if (!film || film.parentElement?.querySelector(".lx-hold")) return false;
  film.insertAdjacentHTML("afterend", screen + drawing + real);
  const stage = film.parentElement!, page = doc.defaultView!;
  const cam = stage.querySelector<HTMLElement>(".lx-cam")!, ui = cam.querySelector<HTMLElement>(".lx-cam-ui")!;
  const stick = cam.querySelector<HTMLElement>(".lx-stick")!, knob = cam.querySelector<HTMLElement>(".lx-knob")!;
  const [left, right] = stage.querySelectorAll(".lx-thumb");
  const flash = film.querySelector<HTMLElement>(".lx-flash"), still = page.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const last = cam.querySelector<HTMLElement>(".lx-last")!, touch = cam.querySelector<HTMLElement>(".lx-touch")!;
  const unit = () => cam.clientWidth / 188;
  // the real hands: shown once they play; they keep to the hero clock (nudged faster or slower, or put right if far out)
  const hands = stage.querySelector<HTMLVideoElement>(".lx-real")!;
  const apple = /Apple/.test(page.navigator.vendor) && hands.canPlayType('video/mp4; codecs="hvc1"') !== "";
  // (?v: a new film gets a new number, so no browser keeps showing the old one)
  hands.src = apple ? "/landing/hands/held-hevc.mov?v=4t" : "/landing/hands/held.webm?v=4t";
  hands.addEventListener("playing", () => stage.setAttribute("data-real", ""), { once: true });
  if (still) hands.addEventListener("loadeddata", () => { hands.currentTime = 0.5; stage.setAttribute("data-real", ""); }, { once: true });
  let lastT = -1, moved = 0;
  const keep = (t: number) => {
    const now = page.performance.now();
    if (t !== lastT) { lastT = t; moved = now; }
    if (still || hands.readyState < 2) return;
    // (the hero stands still when it is off screen: so do the hands)
    if (now - moved > 400) { if (!hands.paused) hands.pause(); return; }
    if (hands.paused) hands.play().catch(() => {});
    let d = t - hands.currentTime;
    if (d > LENGTH / 2) d -= LENGTH;
    if (d < -LENGTH / 2) d += LENGTH;
    if (Math.abs(d) > 0.3) hands.currentTime = t;
    else hands.playbackRate = clamp(1 + d * 2, 0.85, 1.15);
  };
  // the real hands are held, not mounted: the hands, the phone and its screen sway together a little (slow, never the same twice
  // in a round, on the hero clock so it loops), about the phone's middle
  const swaying: HTMLElement[] = [film as HTMLElement, cam, hands];
  const sway = (t: number) => {
    const strip = stage.querySelector<HTMLElement>(":scope > .lp-photos");
    if (strip && !swaying.includes(strip)) swaying.push(strip);
    const w = (k: number) => (2 * Math.PI * k * t) / LENGTH;
    const x = 0.9 * Math.sin(w(3) + 0.4) + 0.5 * Math.sin(w(7) + 2.1), y = 0.7 * Math.sin(w(4) + 1.3) + 0.35 * Math.sin(w(9) + 0.2);
    const r = 0.28 * Math.sin(w(5) + 2.6) + 0.12 * Math.sin(w(11) + 1.0), u = unit();
    for (const el of swaying) { el.style.translate = `${(x * u).toFixed(2)}px ${(y * u).toFixed(2)}px`; el.style.rotate = `${r.toFixed(3)}deg`; }
  };
  let shown = -1;
  const tick = () => {
    if (!cam.isConnected) return;
    const video = film.querySelector<HTMLVideoElement>(".lx-loop-film"), t = still ? 0.5 : (video?.currentTime ?? 0) % LENGTH;
    const look = still ? 0 : clamp((t - LOOK[0]) / 0.5) * clamp((LENGTH - 1.0 - t) / 0.5);
    keep(t);
    if (!still && stage.hasAttribute("data-real")) sway(t);
    const tap = parseFloat(flash?.style.opacity || "0") > 0.3;
    cam.toggleAttribute("data-tap", tap);
    // (the photographs go with the camera, and come back empty with the next round)
    stage.toggleAttribute("data-look", t > LOOK[0] + 0.25);
    ui.style.opacity = String(1 - look);
    stick.style.opacity = String(look);
    // the last photograph taken, in its corner
    const taken = SHUTTER.filter(s => t >= s + 0.15).length - 1;
    if (taken !== shown) { shown = taken; last.style.backgroundImage = taken < 0 ? "" : `url("${PHOTOS[taken].src}")`; }
    const a = heroAt(t - 0.1), b = heroAt(t + 0.1);
    // the stick: only when the camera walks (forward), the left thumb on it
    const walk = clamp(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.2 / 1.2);
    // (the real left thumb does not move, so neither does the knob under it)
    knob.style.transform = stage.hasAttribute("data-real") ? "" : `translateY(${-walk * 70}%)`;
    const leftTip = [LEFT_REST[0] + (STICK_AT[0] - LEFT_REST[0]) * look, LEFT_REST[1] + (STICK_AT[1] - LEFT_REST[1] - walk * REACH) * look];
    thumb(left, BASE_LEFT, leftTip);
    // the right thumb: below the shutter, on it at each click; in the look round, swiping across the screen while the view turns
    // (it drags as the view speeds up, lets go, and is lifted back for the next stroke: swipe.ts)
    const st = stroke(t), down = !!st?.down, back = st && !down ? (st.p - st.letGo) / (1 - st.letGo) : 0;
    const along = !st ? 0 : down ? (st.p / st.letGo) ** 2 : 1 - (1 - Math.cos(Math.PI * back)) / 2, lift = st && !down ? Math.sin(Math.PI * back) * 5 : 0;
    const swipe = [SWIPE[0] + (SWIPE[1] - SWIPE[0]) * along, 52 - lift];
    const rest = tap ? SHUTTER_AT : [SHUTTER_AT[0] + 3, SHUTTER_AT[1] + 9];
    const over = st ? 1 : look, tip = [rest[0] + (swipe[0] - rest[0]) * over, rest[1] + (swipe[1] - rest[1]) * over];
    thumb(right, BASE_RIGHT, tip);
    // for the hands splat: the left thumb lies on the glass; the right one is just off it between clicks, and lifted on its way back
    const off = st ? (down ? 0 : 2 + lift * 2) : tap ? 0 : 3;
    (stage as HTMLElement & { __thumbs?: Thumbs }).__thumbs = { left: [leftTip[0], leftTip[1], 0], right: [tip[0], tip[1], off] };
    // where it touches the screen, a soft mark
    const u = unit();
    touch.style.opacity = String(down ? 1 : 0);
    touch.style.transform = `translate(${(tip[0] - 3.5) * u}px, ${(tip[1] - 3.5) * u}px)`;
    page.requestAnimationFrame(tick);
  };
  page.requestAnimationFrame(tick);
  return true;
}
