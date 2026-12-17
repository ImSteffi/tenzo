"use client";

import { useEffect, useRef, useState } from "react";
import "./scan-story.css";

/**
 * "From your phone to an open house", told with a real home and moved by the scroll.
 *   step 1  a phone's viewfinder goes to the places the photographs were taken from; at each one it takes the picture,
 *           which drops into a tray, and a dot lights up on the plan of the home
 *   step 2  the viewfinder closes, the photographs fall back into the home, and the scan forms out of points to fill the
 *           screen; the camera then walks on through the rooms, which no photograph can do
 *   step 3  the same live view draws back onto a laptop, and the tour opens on a phone beside it; a button opens the tour itself
 * Everything it shows comes from one Tour (see tours.ts), so another home is another Tour and nothing else changes.
 * It has no clock: every frame it reads --p (0..1) from the [data-track] section it stands in.
 */
export type Pose = readonly [x: number, y: number, z: number, yaw: number, pitch: number];
export type Tour = {
  /** the folder under /public that holds scene.sog and settings.json; also what /stage?tour= is given */
  id: string;
  /** where the button of step 3 goes: the tour itself, to try */
  link: string;
  /** a loop filmed inside the tour (see /record-scenes, Film tours): plays on the phone of step 3 */
  clip: string;
  /** the same loop filmed wide: plays on the laptop of step 3, in time with the phone. Without it the laptop holds the story's last view. */
  wide?: string;
  /** the story's own camera, filmed from its first moment to its last (cameraAt, 0..1): where a live scan would be too heavy, the scroll moves this film instead, so a phone sees what a computer sees */
  film: string;
  /** the first frame of that film, which is the first shot: shown until the scan or the film has loaded */
  poster: string;
  /** how wide the phone that took the photographs saw, in degrees across: the viewfinder of step 1 sees the same */
  lens: number;
  /** the floor plan: the picture, how far the world is turned to stand upright on it (degrees), and the part of the turned world it covers (metres) */
  plan: { src: string; turn: number; min: readonly [number, number]; max: readonly [number, number] };
  /** where every photograph the scan was built from was taken (x, z): the faint dots on the plan */
  spots: readonly (readonly [number, number])[];
  /** the photographs step 1 takes: the picture itself, and where the phone stood and how it was held */
  shots: readonly { photo: string; at: Pose }[];
  /** the walk of step 2, from the last shot on: a pose at each stop */
  walk: readonly Pose[];
};

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The short way round from one heading to another. */
const turn = (a: number, b: number, k: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

/** A point on the walk: Catmull-Rom through the stops, so it passes each one without a corner. */
function along(path: readonly (readonly number[])[], u: number) {
  const x = clamp(u) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(x)), t = x - i;
  const at = (k: number) => path[Math.min(path.length - 1, Math.max(0, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return [0, 1, 2, 3, 4].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
}

const WALK_LENS = 85; // how wide the tour itself is walked: wide enough to take in a room

/**
 * Where the story's camera is at p (0..1) of the scroll, and how wide it sees: x, y, z, heading, tilt, lens. Step 1 goes from
 * shot to shot, held as the phone was and seeing as wide as it did; from the middle of step 2 it walks on through the rooms.
 * The live scan is placed by this, and so is the film of it that phones play (/record-scenes), so the two cannot differ.
 */
export function cameraAt(tour: Tour, p: number) {
  const n = tour.shots.length, a = clamp(p * 3), b = clamp(p * 3 - 1);
  const lens = Math.round(mix(tour.lens, WALK_LENS, ease((b - 0.17) / 0.2)) * 10) / 10;
  if (b >= 0.46) return [...along([tour.shots[n - 1].at, ...tour.walk], (p - 0.487) / 0.42), lens];
  const s = Math.min(n - 1e-6, (a / 0.94) * n), i = Math.floor(s), go = i === 0 ? 1 : ease((s - i) / 0.52);
  const from = tour.shots[Math.max(0, i - 1)].at, to = tour.shots[i].at;
  return [...[0, 1, 2, 3, 4].map((m) => (m === 3 ? turn(from[3], to[3], go) : mix(from[m], to[m], go))), lens];
}

export default function ScanStory({ tour, label }: { tour: Tour; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  // The scroll moves a film of the story's camera (Tour.film), on every device. The live scan it was filmed from (a 24 MB
  // viewer in a same-origin frame, so on the page's own thread) made the scroll stutter on ordinary computers.
  const [film, setFilm] = useState(false);

  useEffect(() => {
    const el = root.current!, host = el.closest<HTMLElement>("[data-track]");
    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const screen = q(".sc-screen"), view = q(".sc-view"), cam = q(".sc-cam"), flashEl = q(".sc-flash"), shade = q(".sc-shade");
    const plan = q(".sc-plan"), marker = q(".sc-me"), phone = q(".sc-phone"), link = q(".sc-link");
    const photos = [...el.querySelectorAll<HTMLElement>(".sc-photo")], dots = [...el.querySelectorAll<HTMLElement>(".sc-shot")];
    const clip = q<HTMLVideoElement>(".sc-phone video"), loop = el.querySelector<HTMLVideoElement>(".sc-loop");
    const n = tour.shots.length;
    // where a place in the home (x, z) is on the plan, as shares of its width and height
    const pc = Math.cos((tour.plan.turn * Math.PI) / 180), ps = Math.sin((tour.plan.turn * Math.PI) / 180);
    const onPlan = (x: number, z: number) => [(x * pc - z * ps - tour.plan.min[0]) / (tour.plan.max[0] - tour.plan.min[0]), (x * ps + z * pc - tour.plan.min[1]) / (tour.plan.max[1] - tour.plan.min[1])];
    let visible = false, raf = 0, shown = -1, size = "";

    // The film is asked for when the visitor is about a screen away.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); setFilm(true); } }, { rootMargin: "150% 0px" });
    near.observe(el);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const p = clamp(Number(host?.style.getPropertyValue("--p")) || 0);
      const W = el.clientWidth, H = el.clientHeight, key = `${W}x${H}`;
      if (Math.abs(p - shown) < 0.0004 && key === size) return;
      const resized = key !== size; // sizes are written only when the stage itself changes size
      shown = p;
      size = key;
      const wide = W > 860;
      // the part of the stage the pictures have to themselves: beside the text on a wide screen, under it on a narrow one
      const fx = wide ? 0.47 * W : 0.05 * W, fy = wide ? 0.13 * H : 0.27 * H, fw = wide ? 0.5 * W : 0.9 * W, fh = wide ? 0.76 * H : 0.5 * H;
      const a = clamp(p * 3), b = clamp(p * 3 - 1), c = clamp(p * 3 - 2);
      // On a narrow screen the last step shares the stage with what the page puts under it (its form), so its devices stand higher.
      const lift = wide ? 0 : 0.1 * H;

      // ---- step 1: which shot the phone is on, how far it has come to it, and whether it has taken it
      const s = Math.min(n - 1e-6, (a / 0.94) * n), i = Math.floor(s), f = s - i;
      const flash = Math.max(0, 1 - Math.abs(f - 0.62) / 0.07) * (a < 1 ? 1 : 0);
      const taken = (k: number) => (k < i ? 1 : k > i ? 0 : ease((f - 0.62) / 0.36));

      // ---- step 2: the viewfinder closes, the scan forms out of points; step 3: it draws back onto a laptop
      const closed = ease(b / 0.15), form = ease((b - 0.2) / 0.4), back = ease(c / 0.52);
      const inPhone = b < 0.17, device = inPhone ? 1 - closed * 0.0 : back;

      // the view's frame: a phone held sideways, then the whole stage, then a laptop's screen
      const ratio = wide ? H / W : 0.625;
      const pw = Math.min(fw * (wide ? 0.66 : 0.92), (fh * 0.6) / ratio), ph = pw * ratio;
      // step 1 is one block, centred in its area: the phone with the plan beside it, and the tray of photographs under both
      const tray = Math.min((fw - (n - 1) * 12) / n, wide ? 190 : 120), gap = wide ? 40 : 22;
      // On a wide screen the plan stands beside the phone. On a narrow one it goes under the tray, as large as the screen leaves room
      // for above its foot (FOOT: what a page keeps at the bottom of a phone screen, such as a bar with its button), and the
      // phone, the tray and the plan are one block, centred in the stage below the title.
      const FOOT = 92, planRatio = (tour.plan.max[1] - tour.plan.min[1]) / (tour.plan.max[0] - tour.plan.min[0]);
      const shots = ph + gap + tray * 0.75;
      const planH = wide ? 0 : Math.max(0, Math.min(fw * 0.62 * planRatio, H - FOOT - fy - shots - gap));
      const top = wide ? fy + (fh - shots) / 2 : fy + Math.max(0, (H - FOOT - fy - (shots + (planH ? gap + planH : 0))) / 2);
      const phoneX = wide ? fx + pw / 2 : fx + fw / 2, phoneY = top + ph / 2, trayY = top + ph + gap + tray * 0.375;
      // Step 3 on a wide screen: the laptop and the phone stand side by side on one table (their bottoms level), the phone keeping
      // the same margin from the right edge as the page's text keeps from the left (the page's gutter, and its 1360px column), and
      // the two together no wider than 56% of that column, so they stay clear of the title. (1.17: the laptop's base, wider than its lid.)
      const edge = Math.max(Math.min(Math.max(20, 0.042 * W), 64), (W - 1360) / 2), between = Math.max(28, 0.03 * W);
      let lw = wide ? Math.min(fw * 0.62, (fh * 0.7) / ratio) : fw * 0.72, hh = Math.min(fh * (wide ? 0.62 : 0.48), lw * 1.05);
      const pair = lw * 1.17 + between + (hh * 9) / 19.2, room = 0.56 * (W - 2 * edge);
      if (wide && pair > room) { const f = (room - between) / (pair - between); lw *= f; hh *= f; }
      const lh = lw * ratio, handW = (hh * 9) / 19.2;
      const lapX = wide ? W - edge - handW - between - (lw * 1.17) / 2 : fx + 0.4 * fw, lapY = fy + 0.47 * fh - lift;
      const [tw, th, cx, cy] = inPhone ? [pw, ph, phoneX, phoneY] : [mix(W, lw, back), mix(H, lh, back), mix(W / 2, lapX, back), mix(H / 2, lapY, back)];
      // In the phone the view is a box of the phone's own size, so the scan is drawn no larger than it is seen. From there on it is
      // the whole stage, only scaled as it draws back onto the laptop, which costs the live scan nothing. (On an upright screen it is
      // a film, and its box is simply redrawn.) The change of size falls in the moment the view is closed, so it is never seen.
      const boxed = !wide || inPhone, k = boxed ? 1 : tw / W;
      screen.style.transform = `translate(${cx - tw / 2}px, ${cy - th / 2}px) scale(${k})`;
      const bw = boxed ? `${Math.round(tw)}px` : "", bh = boxed ? `${Math.round(th)}px` : "";
      if (screen.style.width !== bw) screen.style.width = bw;
      if (screen.style.height !== bh) screen.style.height = bh;
      screen.style.setProperty("--k", String(device));
      screen.style.setProperty("--inv", String(1 / k));
      screen.dataset.as = inPhone ? "phone" : "laptop";

      // the view itself: plain in the viewfinder, gone while it closes, then formed out of points that grow until they close into the picture
      const points = inPhone ? 1 - closed : form;
      view.style.opacity = points > 0 ? "1" : "0";
      view.style.setProperty("--dot", points >= 1 ? "99px" : `${(points * 10.5).toFixed(2)}px`);
      view.dataset.formed = String(points >= 1);
      cam.style.opacity = String(inPhone ? 1 - closed : 0);
      flashEl.style.opacity = String(flash);
      shade.style.opacity = String(inPhone ? 0 : Math.min(1, form * 2.5) * (1 - back));

      // the photographs: out of the phone into a tray under it, then back into the home as it forms
      const trayX = (j: number) => fx + fw / 2 + (j - (n - 1) / 2) * (tray + 12);
      photos.forEach((el2, j) => {
        const out = taken(j), fall = ease(((b - 0.08) / 0.34) * (n + 1.5) / 2.5 - j / 2.5);
        const x = mix(mix(cx, trayX(j), out), W / 2 + (wide ? 0.1 * W : 0), fall), y = mix(mix(cy, trayY, out), H / 2, fall);
        // one size for good (the tray's), then only moved and scaled, so no frame lays the page out again
        if (resized) el2.style.width = `${Math.round(tray)}px`;
        el2.style.transform = `translate(${x - tray / 2}px, ${y - tray * 0.375}px) rotate(${(1 - out) * -3 + (j % 2 ? 1.5 : -1.5) * out * (1 - fall)}deg) scale(${mix((pw * 0.6) / tray, 1, out) * (1 - 0.7 * fall)})`;
        el2.style.opacity = String(Math.min(1, out * 3) * (1 - fall));
      });

      // the plan: where the phone is, and which pictures it has taken
      const [px, , pz, pyaw] = cameraAt(tour, p);
      const planW = wide ? Math.min(fw - pw - 28, 320) : planH / planRatio, planTall = wide ? planW * planRatio : planH;
      const planX = wide ? fx + fw - planW : fx + (fw - planW) / 2, planY = wide ? top : top + shots + gap;
      if (resized) { plan.style.width = `${Math.round(planW)}px`; plan.style.height = `${Math.round(planTall)}px`; plan.style.transform = `translate(${Math.round(planX)}px, ${Math.round(planY)}px)`; }
      plan.style.opacity = String(inPhone && planW > 0 ? 1 - closed : 0);
      dots.forEach((d, j) => { const on = String(taken(j) > 0.2); if (d.dataset.on !== on) d.dataset.on = on; });
      const [mx, my] = onPlan(px, pz);
      marker.style.left = `${mx * 100}%`;
      marker.style.top = `${my * 100}%`;
      marker.style.setProperty("--yaw", `${tour.plan.turn - pyaw}deg`);

      // step 3: the tour opens on a phone beside the laptop, from one link
      const up = ease((c - 0.34) / 0.36), said = ease((c - 0.55) / 0.3);
      if (resized) phone.style.height = `${Math.round(hh)}px`;
      // on a wide screen its foot is level with the laptop's (the base ends 28px under the screen)
      const handX = wide ? W - edge - handW : fx + 0.88 * fw - handW / 2, handY = wide ? lapY + lh / 2 + 28 - hh : fy + 0.55 * fh - lift - hh / 2;
      phone.style.transform = `translate(${handX}px, ${handY + (1 - up) * 60}px)`;
      phone.style.opacity = String(up);
      const linkY = lapY + lh / 2 + (wide ? 68 : 48);
      link.style.transform = `translate(${lapX}px, ${linkY + (1 - said) * 14}px) translateX(-50%)`;
      // Where the story's last thing (the button) ends, from the top of the stage, for the page around it (--sc-foot): on a
      // phone it draws what follows up over the foot of the stage and keeps it clear of the button.
      if (resized) host?.parentElement?.style.setProperty("--sc-foot", `${Math.round(linkY + link.offsetHeight)}px`);
      link.style.opacity = String(said);
      // a real link to the tour, but only once it can be seen: hidden, it neither takes a click nor a Tab
      const shown2 = said > 0.5;
      if ((link.tabIndex === 0) !== shown2) { link.tabIndex = shown2 ? 0 : -1; link.style.pointerEvents = shown2 ? "" : "none"; }
      if (b > 0 && clip.preload === "none") clip.preload = "auto"; // fetched during step 2, so step 3 does not start it mid-scroll
      if (up > 0 && clip.paused) clip.play().catch(() => {}); else if (up === 0 && !clip.paused) clip.pause();
      // the laptop: once the view has settled on it, the same tour plays there, taken up at the moment the phone has reached
      if (loop) {
        const on = ease((c - 0.56) / 0.14);
        loop.style.opacity = String(on);
        if (b > 0 && loop.preload === "none") loop.preload = "auto";
        if (on > 0 && loop.paused) { if (loop.readyState >= 1 && clip.readyState >= 1) loop.currentTime = clip.currentTime; loop.play().catch(() => {}); } else if (on === 0 && !loop.paused) loop.pause();
      }

      // the camera, as a film of it: the scroll is its clock
      const v = el.querySelector<HTMLVideoElement>(".sc-film");
      if (v && v.readyState >= 1 && !v.seeking && v.duration) { const t = p * (v.duration - 0.05); if (Math.abs(v.currentTime - t) > 0.012) v.currentTime = t; }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); near.disconnect(); io.disconnect(); };
  }, [tour]);

  const turned = (tour.plan.turn * Math.PI) / 180;
  const place = (x: number, z: number) => ({
    left: `${((x * Math.cos(turned) - z * Math.sin(turned) - tour.plan.min[0]) / (tour.plan.max[0] - tour.plan.min[0])) * 100}%`,
    top: `${((x * Math.sin(turned) + z * Math.cos(turned) - tour.plan.min[1]) / (tour.plan.max[1] - tour.plan.min[1])) * 100}%`,
  });
  return (
    <div ref={root} className="sc">
      <div className="sc-screen" role="img" aria-label={label}>
        <div className="sc-view">
          {/* eslint-disable-next-line @next/next/no-img-element -- a plain still under the live view, swapped by the scroll, not content to optimise */}
          <img src={tour.poster} alt="" />
          {film && <video className="sc-film" src={tour.film} poster={tour.poster} muted playsInline preload="auto" disablePictureInPicture ref={(v) => { v?.play().then(() => v.pause()).catch(() => {}); /* a film that has never played has no frames to seek to on phones */ }} />}
          {tour.wide && <video className="sc-loop" src={tour.wide} muted loop playsInline preload="none" disablePictureInPicture style={{ opacity: 0 }} />}
        </div>
        {/* the camera app over the view while it is a phone: frame corners, the shutter, and the flash of each photo */}
        <div className="sc-cam" aria-hidden="true"><i /><i /><i /><i /><b /></div>
        <div className="sc-flash" aria-hidden="true" />
        <i className="sc-base" aria-hidden="true" />
      </div>
      <div className="sc-shade" aria-hidden="true" />
      <div className="sc-plan" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- sized by the scroll */}
        <img src={tour.plan.src} alt="" loading="lazy" decoding="async" />
        {tour.spots.map(([x, z], i) => <i key={i} className="sc-spot" style={place(x, z)} />)}
        {tour.shots.map(({ at }, i) => <i key={i} className="sc-shot" style={place(at[0], at[2])} />)}
        <i className="sc-me" />
      </div>
      <div className="sc-photos" aria-hidden="true">
        {tour.shots.map(({ photo }) => (
          // eslint-disable-next-line @next/next/no-img-element -- placed and sized every frame by the scroll
          <img key={photo} className="sc-photo" src={photo} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <div className="sc-phone" aria-hidden="true">
        <video src={tour.clip} poster={tour.clip.replace(/\.mp4$/, ".webp")} muted loop playsInline preload="none" disablePictureInPicture />
      </div>
      <a className="sc-link" href={tour.link} target="_blank" rel="noopener" tabIndex={-1} style={{ pointerEvents: "none" }}>TRY IT OUT</a>
    </div>
  );
}
