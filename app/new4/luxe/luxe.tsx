"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Lenis from "lenis";
import { ArrowRight, Check, X } from "lucide-react";
import { BrandLogo } from "@/app/(home)/home";
import Tip from "@/components/Tip";
import { PointerCursor } from "@/app/(home)/PointerCursor";
import { useBrand } from "@/components/BrandProvider";
import ScanStory from "@/components/ScanStory";
import { SAMPLE_TOUR as FLAT } from "@/components/ScanStory/tours";
import QuickDemo from "./quick-demo";
import { CONTACT_EMAIL } from "@/lib/i18n";
import HeroLoop from "./HeroLoop";

/*
 * /new4: a 24/7 open house, said quietly (the /new3 page with lime only on the action). One scroll engine drives everything:
 * Lenis for the glide, and one animation frame that hands each [data-track] element its scroll progress as --p (0..1).
 * CSS turns --p into motion using transform, opacity and clip-path only, so it stays on the compositor.
 */

// The one number the page rests on, with where it comes from (the same figure as the front page: app/_front/asia-copy.ts).
const STAT = {
  value: "69",
  text: "of buyers prefer 3D over photos",
  source: "Source: Zillow, 2026 (survey of US buyers)",
};

// "shot list" is trade talk: wherever the copy says it, a tip says what one is.
const SHOT_LIST = "A room-by-room list of the photos we need, e.g. \u2018one from each corner\u2019. You need nothing but your phone.";
const withShotList = (line: string) => {
  const [before, after] = line.split("shot list");
  return after === undefined ? line : <>{before}<Tip text={SHOT_LIST}>shot list</Tip>{after}</>;
};

// Each step is its title alone: the scan beside it tells the rest.
const CHAPTERS = [
  { label: "Photograph", title: ["Take photos", "with your phone"] },
  { label: "Build", title: ["We make it", "walkable"] },
  { label: "Share", title: ["Share it", "everywhere"] },
];

const STANDARD = [
  "Photographed on your own phone, from a short shot list we send you",
  "Every room at its real size, walked freely from hall to terrace",
  "One link for the listing, your website and buyers abroad",
  "Opens in any browser, on any device, with no app",
];

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Lenis, the progress loop, the nav that steps aside on the way down, and headings that rise into view. */
function useScrollEngine(ready: boolean) {
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = document.documentElement;
    root.classList.add("lx-root");
    // The page opens with a curtain, so it always starts at the top rather than where a reload left it.
    if (!location.hash) { history.scrollRestoration = "manual"; window.scrollTo(0, 0); }
    const lenis = still ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    if (lenis && !ready) lenis.stop();
    (window as Window & { __lxLenis?: Lenis | null }).__lxLenis = lenis;

    const tracked = [...document.querySelectorAll<HTMLElement>("[data-track]")];
    const last = new Map<HTMLElement, string>();
    let raf = 0, lastY = window.scrollY;
    const nav = document.querySelector<HTMLElement>(".lx-nav");
    const quote = document.querySelector<HTMLElement>("#quote");

    const frame = (time: number) => {
      lenis?.raf(time);
      const vh = window.innerHeight, y = window.scrollY;
      for (const el of tracked) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        // "end" reaches 1 exactly when the page bottoms out, whatever the screen height.
        const p = el.dataset.track === "pin" ? clamp(-r.top / Math.max(1, r.height - vh))
          : el.dataset.track === "end" ? clamp((vh - r.top) / Math.max(1, r.height))
          : clamp((vh - r.top) / (vh + r.height));
        const value = p.toFixed(4);
        if (last.get(el) === value) continue;
        last.set(el, value);
        el.style.setProperty("--p", value);
        const steps = Number(el.dataset.steps);
        if (steps) el.dataset.step = String(Math.min(steps - 1, Math.floor(p * steps * 0.999 + 0.0005)));
      }
      if (nav) {
        if (y > 160 && y > lastY + 4) nav.dataset.hidden = "true";
        else if (y < lastY - 4 || y < 160) delete nav.dataset.hidden;
        nav.dataset.solid = String(y > vh * 0.6);
        // its button leads to the form, so it steps aside once the form is on screen
        const form = quote?.getBoundingClientRect();
        if (form && form.top < vh * 0.7 && form.bottom > 0) nav.dataset.atform = "true"; else delete nav.dataset.atform;
        // (the phone's bottom bar does not come back after the form)
        // (on a phone the form rides in over the foot of the last step, so the bar leaves as soon as the form shows)
        if (form && form.top < vh * (window.innerWidth <= 860 ? 1 : 0.7)) nav.dataset.past = "true"; else delete nav.dataset.past;
      }
      lastY = y;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    // Smooth anchor jumps through Lenis, so the glide never stutters.
    const onClick = (event: MouseEvent) => {
      const a = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const target = document.querySelector(a.getAttribute("href")!);
      if (!target) return;
      event.preventDefault();
      // (a section says where it wants to be seen from with scroll-margin-top, which Lenis and scrollIntoView both honour)
      if (lenis) lenis.scrollTo(target as HTMLElement, { duration: 1.6 });
      else target.scrollIntoView();
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      lenis?.destroy();
      document.removeEventListener("click", onClick);
      root.classList.remove("lx-root");
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const lenis = (window as Window & { __lxLenis?: Lenis | null }).__lxLenis;
    document.documentElement.classList.toggle("lx-lock", !ready);
    if (ready) lenis?.start();
    return () => document.documentElement.classList.remove("lx-lock");
  }, [ready]);
}

/** Onyx curtain with the logo and a thin bar that follows real loading: the fonts and the first frames of the hero film. */
function Loader({ onDone }: { onDone: () => void }) {
  const brand = useBrand();
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const [quick, setQuick] = useState(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem("lx-seen") === "1"; sessionStorage.setItem("lx-seen", "1"); } catch {}
    // Seen this visit already: no count, the curtain simply lifts.
    if (seen || still) {
      const t = setTimeout(() => { setQuick(true); setLeaving(true); onDone(); setTimeout(() => setGone(true), still ? 0 : 1300); }, 0);
      return () => clearTimeout(t);
    }
    const min = 1700, max = 4200;
    const start = performance.now();
    let loaded = false, raf = 0, shown = 0;
    const hero = document.querySelector<HTMLVideoElement>(".lx-hero video");
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const film = new Promise<void>((resolve) => {
      if (!hero || hero.readyState >= 3) return resolve();
      hero.addEventListener("canplay", () => resolve(), { once: true });
      hero.addEventListener("error", () => resolve(), { once: true });
    });
    Promise.all([fonts, film]).then(() => (loaded = true));

    const tick = (now: number) => {
      const t = now - start;
      // Time alone carries the count to 86; the last stretch waits for the hero film.
      const target = Math.min(loaded ? 100 : 86, (t / Math.max(min, 1)) * 100);
      shown += (Math.max(target, t > max ? 100 : 0) - shown) * 0.12;
      const n = Math.min(100, Math.round(shown + 0.4));
      setCount(n);
      if (n >= 100 && t >= min) {
        setLeaving(true);
        onDone();
        setTimeout(() => setGone(true), 1300);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  if (gone) return null;
  return (
    <div className="lx-loader" data-leaving={leaving || undefined} data-quick={quick || undefined} aria-hidden="true">
      <div className="lx-loader-brand">
        {/* The logo as BrandLogo draws it, without the link: the curtain is not interactive. */}
        <span className="tenzo-mark lx-loader-logo">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M32 5 8 19v26l24 14z" fill="currentColor" />
            <path d="M37 10.5 54 20.5v23L37 53.5z" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
          </svg>
          <span className="tenzo-3d">{brand}</span>
        </span>
        <p className="lx-loader-tag">Visualize the future</p>
      </div>
      <i className="lx-loader-bar" style={{ transform: `scaleX(${count / 100})` }} />
    </div>
  );
}

/** The tour on a phone, drawn in CSS (frame, island, side buttons) with a soft lavender glow behind it; the film plays in its screen. */
function PhoneTour() {
  return (
    <figure className="lx-phone" data-reveal>
      <div className="lx-phone-body">
        <div className="lx-phone-bezel">
          <div className="lx-phone-screen"><Film name="lxflat" label="A 3D tour of a flat, walked through room by room on a phone" /></div>
          <i className="lx-phone-island" aria-hidden="true" />
        </div>
      </div>
    </figure>
  );
}

/** A film that plays only while it is on screen. */
function Film({ name, label, eager = false }: { name: string; label?: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (video.preload === "none") video.preload = "auto"; video.play().catch(() => {}); }
      else video.pause();
    }, { rootMargin: "25% 0px" });
    io.observe(video);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={`/scenes/${name}.mp4`}
      poster={`/scenes/${name}.webp`}
      muted
      loop
      playsInline
      preload={eager ? "auto" : "none"}
      autoPlay={eager}
      disablePictureInPicture
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

// The tour the page lets its visitor walk: the flat of the three steps below, a public tour on our own app (another address than
// this page). Its film in the frame (lxflatwide) is the round through the flat that the phone of the last step plays.
const TOUR = process.env.NEXT_PUBLIC_DEMO_TOUR_URL || "/hero-viewer";

/**
 * The real 3D example. The tour is another site in a frame, so this page cannot reach into it: while the pointer is over it,
 * the browser's own cursor shows in place of the page's, and the wheel belongs to the tour, not the page. A tour running under
 * its film also made the scroll stutter. So until the visitor asks for it there is only the film, which is part of this page:
 * the page's cursor and scroll carry on over it. The button loads the tour, whose own start screen takes the next click (a
 * browser lets a tour take the mouse only from a click inside it). It is let go again by its close button, or once its frame
 * has left the screen. Where the browser has no fullscreen of its own (an iPhone), the tour's fullscreen button asks this page
 * (a "requestFullscreen" message), and the frame then fills the screen itself.
 */
function Demo() {
  const brand = useBrand();
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState(false); // the tour is in the page, in place of its film
  const [full, setFull] = useState(false); // the frame fills the screen, as the tour asked
  const close = () => { setOpen(false); setFull(false); };
  useEffect(() => {
    if (!open) return;
    // (not while it is in fullscreen: the browser's own, or this page's)
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && !document.fullscreenElement && !document.documentElement.classList.contains("lx-tour-full")) close(); });
    io.observe(box.current!);
    // While the pointer is in the tour, the page hears nothing of it, so its own cursor would stand still where it went in (and
    // show beside the tour's view while the tour holds the mouse): it is put away until the pointer comes back out.
    const root = document.documentElement, tour = frame.current!;
    const enter = () => { root.dataset.stockActive = "true"; }, leave = () => { delete root.dataset.stockActive; };
    tour.addEventListener("mouseenter", enter);
    tour.addEventListener("mouseleave", leave);
    // The tour's fullscreen button, where the browser has none: only from the tour itself, in this frame.
    const from = new URL(TOUR, location.href).origin;
    const hear = (e: MessageEvent) => {
      if (e.origin !== from || e.source !== tour.contentWindow) return;
      if (e.data === "requestFullscreen") setFull(true);
      else if (e.data === "exitFullscreen") setFull(false);
    };
    addEventListener("message", hear);
    return () => { io.disconnect(); tour.removeEventListener("mouseenter", enter); tour.removeEventListener("mouseleave", leave); leave(); removeEventListener("message", hear); };
  }, [open]);
  // Filling the screen: the page under it stands still.
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement, lenis = (window as Window & { __lxLenis?: Lenis | null }).__lxLenis;
    root.classList.add("lx-tour-full");
    lenis?.stop();
    return () => { root.classList.remove("lx-tour-full"); lenis?.start(); };
  }, [full]);
  return (
    <div ref={box} className="lx-demo-frame" data-phase={open ? "walking" : "film"} data-full={(open && full) || undefined} onClick={open ? undefined : () => setOpen(true)}>
      {open && <iframe ref={frame} src={TOUR} title={`${brand} 3D home you can walk through`} allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" allowFullScreen />}
      <Film name="lxflatwide" />
      {!open && (
        <button type="button" className="lx-demo-enter" onClick={(e) => { e.stopPropagation(); setOpen(true); }}>
          Walk through this home
          <ArrowRight aria-hidden="true" size={20} strokeWidth={2.25} />
        </button>
      )}
      {/* says what this is before it is touched: the real tour, not a film of one */}
      {!open && <p className="lx-demo-chip"><i aria-hidden="true" />Live 3D tour</p>}
      {open && <button type="button" className="lx-demo-leave" onClick={close}><X aria-hidden="true" size={16} strokeWidth={2.25} />Close tour</button>}
    </div>
  );
}

function Rise({ lines, as: Tag = "h2", className }: { lines: string[]; as?: "h1" | "h2" | "h3"; className?: string }) {
  return (
    <Tag className={`lx-rise ${className ?? ""}`} data-reveal>
      {lines.map((line, i) => (
        <span key={i} className="lx-line"><span style={{ "--i": i } as React.CSSProperties}>{line}</span></span>
      ))}
    </Tag>
  );
}

export default function Luxe() {
  const [ready, setReady] = useState(false);
  const done = useCallback(() => setReady(true), []);
  useScrollEngine(ready);
  const brand = useBrand(); // the page speaks in the name of the domain it is served on

  return (
    <div className="lx" data-ready={ready || undefined}>
      <Loader onDone={done} />
      <a className="lx-skip" href="#main">Skip to content</a>

      <header className="lx-nav">
        <div className="lx-brand"><BrandLogo href="#top" /><span className="lx-tag">Visualize the future</span></div>
        <nav aria-label="Sections">
          <a href="#abroad">Buyers abroad</a>
          <a href="#demo">The home</a>
          <a href="#process">Process</a>
          <a href="#founders">Founders</a>
        </nav>
        <a className="lx-btn lx-btn-lime lx-btn-small" href="#quote">Get started!</a>
      </header>
      {/* On a phone the action sits in thumb reach: a bar at the bottom, from the end of the hero until the form (luxe.css). */}
      <a className="lx-btn lx-btn-lime lx-bar" href="#quote">Get started!</a>

      <main id="main">
        {/* Hero: what the page sells, in one loop. A phone takes four photographs of a living room, and the 3D home made of them
            looks round the room (HeroLoop, hero-loop.ts). It has no button: the page is there to be scrolled. */}
        <section className="lx-hero" id="top" data-track="pin">
          <div className="lx-hero-stage">
            <div className="lx-hero-film">
              <HeroLoop label="A phone takes four photographs of a living room, then the 3D home made from them looks all round the room" />
            </div>
            <div className="lx-hero-shade" aria-hidden="true" />
            <div className="lx-hero-copy">
              <h1 className="lx-hero-title">
                <span className="lx-line"><span>Phone photos</span></span>
                <span className="lx-line"><span>Walkable home</span></span>
              </h1>
              <div className="lx-hero-foot">
                <p>Take photos of a home on your phone. {brand} turns them into a 3D home your buyers walk through from any browser, at any hour.</p>
              </div>
            </div>
          </div>
        </section>

        {/* The pain, straight after the hero: the flights and video calls a tour saves, shown as the week they would have filled. */}
        <section className="lx-open-section" id="abroad">
          <div className="lx-wrap">
            {/* the one number the page rests on, with one short sentence and its source */}
            <div className="lx-open-head">
              <p data-reveal className="lx-open-num lx-fade">{STAT.value}<span>%</span></p>
              <p data-reveal className="lx-open-say lx-fade">{STAT.text}<small>{STAT.source}</small></p>
            </div>
          </div>
        </section>

        {/* The promise in one picture: the tour, open on a buyer's phone, wherever they are. */}
        <section className="lx-anywhere" id="anywhere">
          <div className="lx-wrap lx-anywhere-grid">
            <Rise className="lx-anywhere-title" lines={["Virtual", "showings", "anytime,", "anywhere"]} />
            <PhoneTour />
          </div>
        </section>

        {/* The proof: the real thing, on the page. */}
        <section className="lx-demo" id="demo" data-track="view">
          <div className="lx-wrap">
            <div className="lx-demo-head">
              <Rise lines={["Step inside"]} />
            </div>
          </div>
          <div className="lx-demo-scale"><Demo /></div>
        </section>

        {/* Three chapters on one pinned stage, told with a real scan that fills it (components/ScanStory). Another home is another Tour. */}
        <section className="lx-chapters" id="process" data-track="pin" data-steps={3} data-step="0" aria-label="How it works">
          <div className="lx-chapters-stage">
            <ScanStory tour={FLAT} label="A phone goes round a flat's dining room and living room and takes four photographs; a plan of the flat shows where each was taken. The photographs become a 3D scan of the same flat, and the camera walks on through both rooms. The scan then sits on a laptop, with the same tour open on a phone beside it." />
            <div className="lx-chapters-copy">
              <div className="lx-chapters-texts">
                {CHAPTERS.map((c, i) => (
                  <article key={c.label} data-ch={i}>
                    <h2>{c.title[0]}<br /><span>{c.title[1]}</span></h2>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* The one service and the one action, side by side: what you get, and the form that starts it. */}
        <section className="lx-quote" id="quote">
          <div className="lx-wrap lx-quote-grid">
            <div className="lx-quote-copy">
              <ul className="lx-facts">
                {STANDARD.map((fact, i) => (
                  <li key={fact} data-reveal style={{ "--i": i } as React.CSSProperties}>
                    <Check aria-hidden="true" size={20} strokeWidth={2.5} />
                    <span>{withShotList(fact)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lx-quote-form" data-reveal><QuickDemo locale="en" kind="real-estate" /></div>
          </div>
        </section>

      </main>

      <footer className="lx-footer" data-track="end">
        <div className="lx-wrap lx-footer-top">
          <div className="lx-brand"><BrandLogo href="#top" /><span className="lx-tag">Visualize the future</span></div>
          <nav aria-label="Footer">
            <Link href="/scan">How a scan works</Link>
            <a href="/hero-viewer">Open the viewer</a>
          </nav>
        </div>
        <div className="lx-footer-mark" aria-hidden="true"><span>{brand}</span></div>
        <div className="lx-wrap lx-footer-legal">
          <span>© 2026 {brand}, a brand of Thymos OÜ, Tallinn</span>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </div>
      </footer>
      <div className="t2-pointer-effects"><PointerCursor topLayer /></div>
    </div>
  );
}

