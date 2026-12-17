"use client";

import { useEffect, useRef } from "react";
import { FILM_TALL, LENGTH, LOOK, PHOTOS, SHUTTER } from "./hero-loop";

/**
 * The hero's picture: one loop through the flat (hero-loop.ts). A phone's viewfinder walks the living room and takes four
 * photographs. Each is the real photograph, laid exactly over the film at the moment it is taken (the film stands where the
 * photograph was taken), and then put away in a strip. Then the viewfinder goes, and the 3D home those photographs make looks
 * once round the room, and walks back to where the first was taken, and it begins again.
 *
 * The film covers the screen as a 16:9 box (the cover): what the camera framed is the 4:3 middle of it, as tall as the box.
 * Everything over the film is placed in screen pixels each frame from the film's own clock, so it keeps time with the film
 * whatever the browser does with it.
 */
export default function HeroLoop({ label }: { label: string }) {
  const host = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const box = host.current!, video = film.current!;
    const finder = box.querySelector<HTMLElement>(".lx-finder")!, flash = box.querySelector<HTMLElement>(".lx-flash")!;
    const shots = [...box.querySelectorAll<HTMLElement>(".lx-shot")], slots = [...box.querySelectorAll<HTMLElement>(".lx-slot")];
    const strip = box.querySelector<HTMLElement>(".lx-strip")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
    const half = Math.tan((FILM_TALL * Math.PI) / 360);

    let raf = 0;
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight;
      // the film's box, covering the screen, and the camera's 4:3 frame in it
      const fw = Math.max(W, (H * 16) / 9), fh = (fw * 9) / 16, fx = (W - fw) / 2, fy = (H - fh) / 2;
      const cx = fx + fw / 2, cy = fy + fh / 2;
      const t = still ? 0.5 : video.currentTime % LENGTH;

      // the viewfinder: the frame the camera takes, kept inside the screen; gone while the home is looked round
      const vh = fh, vw = (vh * 4) / 3, inset = Math.min(32, W * 0.05);
      const left = Math.max(cx - vw / 2, inset), right = Math.min(cx + vw / 2, W - inset);
      const top = Math.max(cy - vh / 2, inset + 72), bottom = Math.min(cy + vh / 2, H - inset);
      finder.style.transform = `translate(${left}px, ${top}px)`;
      finder.style.width = `${right - left}px`;
      finder.style.height = `${bottom - top}px`;
      // (it comes back as the walk back to the first photograph ends)
      const look = still ? 0 : clamp((t - LOOK[0]) / 0.5) * clamp((LENGTH - 1.0 - t) / 0.5);
      finder.style.opacity = String(1 - look);
      strip.style.opacity = String(1 - look);

      // the flash: bright at the click, gone a third of a second later
      let bright = 0;
      for (const s of SHUTTER) { const d = t - s; if (d >= -0.04 && d < 0.4) bright = Math.max(bright, d < 0 ? 1 + d / 0.04 : 1 - d / 0.4); }
      flash.style.opacity = String(still ? 0 : bright * 0.85);

      // each photograph: over the film where it was taken, a moment after the click, then into its place in the strip
      shots.forEach((shot, j) => {
        const s = SHUTTER[j], d = t - s, slot = slots[j].getBoundingClientRect(), me = box.getBoundingClientRect();
        const ph = fh * (Math.tan((PHOTOS[j].tall * Math.PI) / 360) / half), pw = (ph * 4) / 3;
        const ax = cx - pw / 2, ay = cy - ph / 2; // where it lies over the film
        const bx = slot.left - me.left, by = slot.top - me.top, bw = slot.width; // its place in the strip
        // there from its click until the look round has begun (it fades with the strip as the viewfinder goes)
        const shown = still ? 1 : d < 0 || t > LOOK[0] + 1 ? 0 : clamp(d / 0.06) * (1 - clamp((t - LOOK[0] - 0.2) / 0.6));
        const k = still ? 1 : ease((d - 0.45) / 0.7); // 0 over the film, 1 in the strip
        const x = ax + (bx - ax) * k, y = ay + (by - ay) * k, w = pw + (bw - pw) * k;
        shot.style.transform = `translate(${x}px, ${y}px) scale(${w / pw})`;
        shot.style.width = `${pw}px`;
        shot.style.opacity = String(shown);
        shot.style.zIndex = k >= 1 ? "2" : ""; // put away, it stays in view over the next one being taken
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={host} className="lx-loop">
      <video ref={film} className="lx-loop-film" src="/scenes/lxloop.mp4" poster="/scenes/lxloop.webp" muted loop playsInline autoPlay preload="auto" disablePictureInPicture role="img" aria-label={label} />
      <i className="lx-flash" aria-hidden="true" />
      <div className="lx-finder" aria-hidden="true"><i /><i /><i /><i /></div>
      {/* plain images: placed and sized by the script every frame, which next/image's own wrapping would only get in the way of */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {PHOTOS.map((p, j) => <img key={p.src} className="lx-shot" src={p.src} alt="" aria-hidden="true" data-n={j} />)}
      <div className="lx-strip" aria-hidden="true">{PHOTOS.map((p) => <i key={p.src} className="lx-slot" />)}</div>
    </div>
  );
}
