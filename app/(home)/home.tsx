"use client";

import { useBrand } from "@/components/BrandProvider";
import { brandContent } from "@/lib/brand";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Lenis from "lenis";
import {
  Fragment,
  useEffect,
  useCallback,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  type MouseEventHandler,
} from "react";
import {
  ArrowRight,
  Clock,
  Menu,
  Moon,
  Share2,
  Sun,
  UserCheck,
  View,
  X,
} from "lucide-react";
import { setNew2Locale } from "./actions";
import { COPY } from "@/app/_shared/vision-copy";
import { WEB3FORMS_ACCESS_KEY, markSent, tooSoon } from "@/app/_shared/parts";
import { useLocale } from "@/components/LocaleProvider";
import type { Locale } from "@/lib/i18n";
import { PAGE, type PageCopy } from "./copy";
import { usePrefersTouchControls } from "@/lib/prefersTouchControls";
import { PRIVACY_URL } from "@/lib/site";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion";

const heroVideo = { url: "/tenzo/videos/preview%20video.mp4" };

// Downloaded SuperSplat viewer (playcanvas/supersplat-viewer), stock UI.
const STOCK_VIEWER =
  "/hero-viewer?stock=1" +
  "&content=" +
  encodeURIComponent("/hero-viewer/splat-on/scene.sog") +
  "&collision=" +
  encodeURIComponent("/hero-viewer/splat-on/scene.voxel.json") +
  "&settings=" +
  encodeURIComponent("/hero-viewer/splat-on/settings.json");
const DEMO_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@example.com";
const LANGS: { id: Locale; code: string }[] = [
  { id: "et", code: "ET" },
  { id: "en", code: "ENG" },
  { id: "ru", code: "RUS" },
];
const BENEFIT_ICONS = [UserCheck, Clock, View, Share2] as const;
const STEP_VIDEO = [
  "/tenzo/videos/real-estate.mp4",
  "/tenzo/videos/venue.mp4",
  "/tenzo/videos/measure%20vid.mp4",
  "/tenzo/videos/share%20vid.mp4",
] as const;

function usePageCopy() {
  return brandContent(PAGE[useLocale().locale], useBrand());
}

function navItems(copy: PageCopy) {
  return [
    [copy.nav.solutions, "#solutions"],
    [copy.nav.how, "#how"],
    [copy.nav.faq, "#faq"],
    [copy.nav.contact, "#quote"],
  ] as const;
}

const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full btn-gold px-6 py-3 text-sm font-medium tracking-wide";
const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-foreground/15 px-6 py-3 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-surface";

const pageShell = "mx-auto w-full max-w-7xl px-4 sm:px-8";

function Section({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`reveal scroll-mt-20 py-20 md:py-28 ${pageShell} ${className}`}
    >
      {children}
    </section>
  );
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;
let openStockWalk: () => void = () => {};

function HeroPreview({ className = "", onActivate }: { className?: string; onActivate?: () => void }) {
  const copy = usePageCopy();
  const [shown, setShown] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setShown(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);
    return (
      <div
        className={`relative overflow-hidden rounded-[2rem] bg-card frame-premium ${className}`}
        style={
          reduced
            ? undefined
            : {
                clipPath: shown
                  ? "inset(0 0 0 0 round 2rem)"
                  : "inset(0 50% 0 50% round 2rem)",
                opacity: shown ? 1 : 0,
                transition:
                  "clip-path 1860ms cubic-bezier(0.22, 1, 0.36, 1), opacity 1860ms cubic-bezier(0.22, 1, 0.36, 1)",
              }
        }
      >
        {!shown ? null : (
          <>
            <video
              src={heroVideo.url}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <button
              type="button"
              aria-label={copy.viewer.openBelow}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onActivate}
              className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center px-4 focus-visible:outline-none"
            >
              <span className="font-demo whitespace-nowrap text-[clamp(2rem,6vw,6rem)] leading-none tracking-tight text-viewer-ink uppercase">
                {copy.viewer.try}
              </span>
            </button>
          </>
        )}
      </div>
    );
}

function viewerKeys(copy: PageCopy): [string, string][] {
  return [
    ["WASD", copy.viewer.move],
    ["MOUSE", copy.viewer.look],
    ["SPACE", copy.viewer.jump],
    ["M", copy.viewer.measure],
    ["C", copy.viewer.clear],
    ["Z", copy.viewer.zoom],
    ["F", copy.viewer.fullscreen],
  ];
}

/** Keep the shared viewer; prefer the hosted demo and retain the original scene as backup. */
function HomeDemoWalk({className}:{className:string}) {
  const [source,setSource]=useState<string|null>(null);
  const timeout=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const ready=useCallback(()=>clearTimeout(timeout.current),[]);
  useEffect(()=>{
    let alive=true;
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),10000);
    void fetch("/api/default-demo",{cache:"no-store",signal:controller.signal})
      .then(response=>response.ok?response.json():{available:false})
      .then(data=>{
        if(!alive)return;
        if(data.available===true&&typeof data.base==="string"){
          const base:string=data.base;
          setSource("/hero-viewer?stock=1&noanim=1&content="+encodeURIComponent(base+"meta.json")+"&collision="+encodeURIComponent(base+"scene.voxel.json")+"&settings="+encodeURIComponent("/hero-settings.json"));
          timeout.current=setTimeout(()=>{if(alive)setSource(STOCK_VIEWER);},30000);
        }else setSource(STOCK_VIEWER);
      })
      .catch(()=>{if(alive)setSource(STOCK_VIEWER);})
      .finally(()=>clearTimeout(deadline));
    return()=>{alive=false;controller.abort();clearTimeout(deadline);clearTimeout(timeout.current);};
  },[]);
  // Mount the same viewer immediately so the hero's activation remains available while checking.
  return <StockWalk className={className} src={source??STOCK_VIEWER} onReady={source&&source!==STOCK_VIEWER?ready:undefined}/>;
}
export function StockWalk({ className = "", src = STOCK_VIEWER, preview = heroVideo.url, onReady, showStartPrompt = true, autoStart = false }: { className?: string; src?: string; preview?: string; onReady?: () => void; showStartPrompt?: boolean; autoStart?: boolean }) {
  const copy = usePageCopy();
  const touchControls = usePrefersTouchControls();
  const keys = viewerKeys(copy);
  const [active, setActive] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [mobileFullscreen, setMobileFullscreen] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const startPending = useRef(false);
  const activateRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!mobileFullscreen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileFullscreen]);
  useEffect(() => {
    const video = videoRef.current;
    if (active || revealed) video?.pause();
    else void video?.play().catch(() => {});
  }, [active, revealed, preview]);
  useEffect(() => {
    const root = document.documentElement;
    if (active) root.dataset.stockActive = "true";
    else delete root.dataset.stockActive;
    return () => { delete root.dataset.stockActive; };
  }, [active]);
  // Once per visitor, when the walk starts: how to move. A press inside the viewer's frame never reaches this page, but the
  // page loses focus to the frame, so that blur counts as the first touch (after a moment: starting may focus the frame).
  const [walkHint, setWalkHint] = useState(false);
  useEffect(() => {
    if (!active) return;
    try { if (localStorage.getItem("shap3d-hint-walk")) return; localStorage.setItem("shap3d-hint-walk", "1"); } catch { return; }
    setWalkHint(true);
    const off = () => setWalkHint(false), timer = setTimeout(off, 6000), listen = setTimeout(() => addEventListener("blur", off), 800);
    return () => { clearTimeout(timer); clearTimeout(listen); removeEventListener("blur", off); };
  }, [active]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const iframe = frameRef.current?.querySelector("iframe");
      if (event.origin !== window.location.origin || event.source !== iframe?.contentWindow) return;
      if (event.data === "requestFullscreen" || event.data === "exitFullscreen") {
        setMobileFullscreen(event.data === "requestFullscreen");
        return;
      }
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "tenzo:viewer-ready") {
        onReady?.();
        if (autoStart || startPending.current) {
          const target = iframe?.contentWindow as (Window & { tenzoStartWalk?: () => void; tenzoWorldTourInteractive?: () => void }) | null;
          target?.focus();
          target?.tenzoWorldTourInteractive?.();
          target?.tenzoStartWalk?.();
        }
      }
      if (data.type === "tenzo:viewer-enter") {
        startPending.current = false;
        setRevealed(true);
        setActive(true);
      } else if (data.type === "tenzo:viewer-exit") {
        setActive(false);
        setRevealed(false);
        setMobileFullscreen(false);
        setMeasuring(false);
        setInstructionsOpen(false);
      } else if (data.type === "tenzo:instructions") setInstructionsOpen(!!data.open);
      else if (data.type === "tenzo:measure") setMeasuring(!!data.enabled);
    };
    // Hero scrolls to the native start screen. Capture is requested only by a
    // real click inside the iframe, never by the parent or a postMessage.
    const activate = () => {
      startPending.current = true;
      setRevealed(true);
      const target = frameRef.current?.querySelector("iframe")?.contentWindow as (Window & {tenzoStartWalk?:()=>void;tenzoWorldTourInteractive?:()=>void}) | null;
      target?.focus();
      target?.tenzoWorldTourInteractive?.();
      target?.tenzoStartWalk?.();
    };
    activateRef.current = activate;
    openStockWalk = activate;
    const onActivate = (event:Event) => {
      const section = (event as CustomEvent<HTMLElement>).detail;
      if(section?.contains(frameRef.current)){
        delete section.dataset.viewerActivation;
        activate();
      }
    };
    document.addEventListener("tenzo:activate-viewer",onActivate);
    const pendingSection=frameRef.current?.closest<HTMLElement>('[data-viewer-activation="pending"]');
    if(pendingSection){delete pendingSection.dataset.viewerActivation;activate();}
    window.addEventListener("message", onMessage);
    return () => {
      openStockWalk = () => {};
      document.removeEventListener("tenzo:activate-viewer",onActivate);
      window.removeEventListener("message", onMessage);
    };
  }, [onReady, autoStart]);
  const postKeys = (target: Window | null | undefined) => {
    target?.postMessage({ type: "tenzo:keys", rows: viewerKeys(copy), open: copy.viewer.openInstructions, close: copy.viewer.closeInstructions, measuring: copy.viewer.measuring }, window.location.origin);
  };
  useEffect(() => {
    frameRef.current?.querySelector("iframe")?.contentWindow?.postMessage({ type: "tenzo:keys", rows: viewerKeys(copy), open: copy.viewer.openInstructions, close: copy.viewer.closeInstructions, measuring: copy.viewer.measuring }, window.location.origin);
  }, [copy]);

  return (
    <div
      ref={frameRef}
      data-viewer-frame
      style={mobileFullscreen ? { position: "fixed", inset: 0, width: "100%", height: "100dvh", zIndex: 10000, borderRadius: 0 } : undefined}
      className={`relative overflow-hidden rounded-[2rem] bg-card ${className}`}
    >
      <iframe
        src={src}
        title="SuperSplat viewer"
        loading="lazy"
        allow="fullscreen; xr-spatial-tracking; pointer-lock"
        allowFullScreen
        data-active={active ? "true" : "false"}
        // Let page scrolling pass through the preview until the user starts the tour.
        style={{ pointerEvents: active || revealed ? "auto" : "none" }}
        tabIndex={active || revealed ? 0 : -1}
        onLoad={(event) => {
          postKeys(event.currentTarget.contentWindow);
          event.currentTarget.contentWindow?.postMessage({ type: "tenzo:viewer-ping" }, window.location.origin);
        }}
        className="h-full w-full border-0"
      />
      {walkHint && <p role="status" style={{ position: "absolute", zIndex: 5, top: 16, left: "50%", transform: "translateX(-50%)", maxWidth: "calc(100% - 32px)", margin: 0, padding: "10px 16px", borderRadius: 999, background: "rgba(1, 1, 13, 0.78)", boxShadow: "inset 0 0 0 1px rgba(201, 188, 255, 0.45)", color: "#fff", font: "500 14px/1.35 system-ui, sans-serif", textAlign: "center", pointerEvents: "none" }}>{copy.viewer.walkHint}</p>}
      {preview && !active && !revealed && <video
        ref={videoRef}
        src={preview}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        style={{
          opacity: active || revealed ? 0 : 1,
          transition: "opacity 300ms ease",
        }}
      />}
      {!active && <button
        type="button"
        aria-label={copy.viewer.try}
        className="absolute inset-0 z-20"
        style={{background:"transparent",border:0,padding:0}}
        onClick={() => activateRef.current()}
      />}
      {active && touchControls && (
        <button
          type="button"
          aria-label={copy.viewer.closeViewer}
          className="viewer-close absolute top-4 right-4 z-30"
          onClick={() => {
            setActive(false);
            setRevealed(false);
            setMobileFullscreen(false);
            frameRef.current?.querySelector("iframe")?.contentWindow?.postMessage(
              { type: "tenzo:viewer-cover" }, window.location.origin,
            );
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <g fill="none" stroke="black" strokeWidth="2" strokeLinejoin="round" opacity="0.4">
              <path d="M6 5 12 11 18 5 19 6 13 12 19 18 18 19 12 13 6 19 5 18 11 12 5 6Z" />
            </g>
            <path fill="currentColor" d="M6 5 12 11 18 5 19 6 13 12 19 18 18 19 12 13 6 19 5 18 11 12 5 6Z" />
          </svg>
        </button>
      )}
      {active && !touchControls ? (
        <div
          aria-expanded={instructionsOpen}
          className="pointer-events-none absolute right-6 bottom-6 z-30 text-[13px] leading-5 text-white"
          style={{
            backgroundColor: "rgb(0 0 0 / 0.6)",
            borderRadius: "20px",
            padding: "10px 14px",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
        >
          {measuring ? (
            <p className="mb-1.5 font-medium tracking-[0.04em]">
              {copy.viewer.measuring}
            </p>
          ) : null}
          <div
            aria-label={copy.viewer.controls}
            className="grid items-baseline"
            style={{
              gridTemplateColumns: "max-content max-content",
              columnGap: "1rem",
            }}
          >
            <div
              className="grid"
              style={{
                gridColumn: "1 / -1",
                gridTemplateColumns: "subgrid",
                gridTemplateRows: instructionsOpen ? "1fr" : "0fr",
                transition:
                  "grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <div
                className="grid overflow-hidden"
                style={{
                  gridColumn: "1 / -1",
                  gridTemplateColumns: "subgrid",
                  minHeight: 0,
                  opacity: instructionsOpen ? 1 : 0,
                  transition: "opacity 220ms ease",
                }}
              >
                {keys.map(([key, label]) => (
                  <Fragment key={key}>
                    <span className="font-medium tracking-[0.08em] whitespace-nowrap">
                      {key}
                    </span>
                    <span className="font-normal whitespace-nowrap text-white/75">
                      {label}
                    </span>
                  </Fragment>
                ))}
              </div>
            </div>
            <span className="font-medium tracking-[0.08em] whitespace-nowrap">
              I
            </span>
            <span className="font-normal whitespace-nowrap text-white/75">
              {instructionsOpen
                ? copy.viewer.closeInstructions
                : copy.viewer.openInstructions}
            </span>
          </div>
        </div>
      ) : !active && showStartPrompt ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4"
        >
          <span className="font-demo whitespace-nowrap text-[clamp(2rem,6vw,6rem)] leading-none tracking-tight text-viewer-ink uppercase">
            {copy.viewer.try}
          </span>
        </div>
      ) : null}

    </div>
  );
}

function Hero() {
  const copy = usePageCopy();
  const [headerH, setHeaderH] = useState(0);
  const lenisRef = useRef<Lenis | null>(null);

  // The hero frame only plays the scan clip; clicking it hands over to the walkable viewer below.
  const goToWalk = () => {
    const el = document.getElementById("walk");
    if (!el) return;
    openStockWalk();
    if (lenisRef.current)
      lenisRef.current.scrollTo(el, {
        duration: 0.9,
        easing: easeOut,
        force: true,
        offset: -16,
      });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    const header = document.getElementById("site-header");
    const measure = () => setHeaderH(header?.offsetHeight ?? 0);
    measure();
    const ro = header ? new ResizeObserver(measure) : null;
    if (header) ro?.observe(header);
    return () => ro?.disconnect();
  }, []);

  useEffect(() => {
    const lenis = new Lenis({ smoothWheel: true, syncTouch: false, wheelMultiplier: 0.9, lerp: 0.1 });
    lenisRef.current = lenis;
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return (
    <div className={pageShell} style={{ ["--hdr" as string]: `${headerH}px` }}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col justify-center">
          <p className="eyebrow">{copy.hero.eyebrow}</p>
          <h2 className="mt-4 text-4xl leading-[1.05] md:text-5xl">
            {copy.hero.titleBefore} <em>{copy.hero.titleEm}</em>
          </h2>
        </div>
        <HeroPreview
          onActivate={goToWalk}
          className="h-[60vh] min-h-[360px] lg:h-[min(62vh,620px)]"
        />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {copy.hero.chips.map((t) => (
          <div key={t} className="text-center font-sans font-semibold">
            {t}
          </div>
        ))}
      </div>
    </div>
  );
}

function TwinCard({
  name,
  tag,
  line,
  body,
  cta,
  image,
  ghost,
}: {
  name: string;
  tag: string;
  line: string;
  body: string;
  cta: string;
  image: string;
  ghost?: boolean;
}) {
  return (
    <article className="group flex flex-col rounded-[28px] border border-border bg-card p-5 transition-colors duration-300 hover:border-foreground/20 md:p-7">
      <header className="flex items-baseline justify-between gap-4 px-1">
        <h3 className="text-3xl md:text-4xl">{name}</h3>
        <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
          {tag}
        </span>
      </header>
      <div className="relative mt-5 h-[240px] overflow-hidden rounded-[18px] border border-border bg-surface md:h-[300px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-7">
        <p className="font-sans text-xl font-semibold leading-snug text-lime-strong md:text-2xl">
          {line}
        </p>
        <p className="mt-3 text-base text-muted-foreground md:text-lg">
          {body}
        </p>
        <div className="mt-auto pt-7">
          <a
            href="#quote"
            className={`${ghost ? btnGhost : btnPrimary} w-full`}
          >
            {cta} <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

const quoteField =
  "w-full rounded-lg border border-border bg-background px-4 py-3 font-sans text-sm text-foreground";

function QuoteField({
  label,
  error,
  wide,
  children,
}: {
  label: string;
  error?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={wide ? "block sm:col-span-2" : "block"}>
      <span className="mb-2 block font-sans text-sm text-muted-foreground">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block font-sans text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function QuoteForm() {
  const brand = useBrand();
  const quoteCopy = COPY[useLocale().locale].form;
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || sent) return;

    const data = new FormData(event.currentTarget);
    if (data.get("botcheck") || tooSoon()) {
      setSent(true);
      return;
    }

    const next: Record<string, string> = {};
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const city = String(data.get("city") || "").trim();
    if (!name) next.name = quoteCopy.errName;
    if (!email) next.email = quoteCopy.errEmail;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      next.email = quoteCopy.errEmailInvalid;
    if (!city) next.city = quoteCopy.errCity;
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload: Record<string, string> = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: `${brand}: ${name} - ${city}`,
      from_name: `${brand} contact`,
      name,
      email,
      city,
    };
    for (const key of ["website", "message"] as const) {
      const value = String(data.get(key) || "").trim();
      if (value) payload[key] = value;
    }

    setSending(true);
    setSendError(false);
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { success?: boolean };
      if (!response.ok || result.success !== true) {
        setSendError(true);
        return;
      }
      markSent();
      setSent(true);
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <p className="rounded-[24px] border border-border bg-surface px-8 py-16 text-center font-demo text-3xl">
        {quoteCopy.thanks}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-5 rounded-[24px] border border-border bg-surface p-6 sm:grid-cols-2 sm:p-10"
      onSubmit={submit}
    >
      <input
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      <QuoteField label={quoteCopy.name} error={errors.name}>
        <input name="name" className={quoteField} autoComplete="name" />
      </QuoteField>
      <QuoteField label={quoteCopy.email} error={errors.email}>
        <input
          name="email"
          type="email"
          className={quoteField}
          autoComplete="email"
        />
      </QuoteField>
      <QuoteField label={quoteCopy.website}>
        <input
          name="website"
          className={quoteField}
          placeholder={quoteCopy.websitePlaceholder}
        />
      </QuoteField>
      <QuoteField label={quoteCopy.city} error={errors.city}>
        <input name="city" className={quoteField} />
      </QuoteField>
      <QuoteField label={quoteCopy.message} wide>
        <textarea
          name="message"
          rows={4}
          maxLength={5000}
          className={`${quoteField} resize-none`}
          onInput={(event) => {
            const box = event.currentTarget;
            box.style.height = "auto";
            box.style.height = `${box.scrollHeight}px`;
          }}
        />
      </QuoteField>
      <div className="sm:col-span-2">
        {sendError ? (
          <span className="mb-3 block font-sans text-sm text-destructive">
            {quoteCopy.errSend}
          </span>
        ) : null}
        <button type="submit" className={btnPrimary} disabled={sending}>
          {sending ? quoteCopy.sending : quoteCopy.submit}
        </button>
        <p className="mt-3 font-sans text-sm text-muted-foreground">
          {quoteCopy.privacy}{" "}
          <a href={PRIVACY_URL} className="underline underline-offset-4">
            {quoteCopy.privacyLink}
          </a>
        </p>
      </div>
    </form>
  );
}

function ThemeToggle() {
  const copy = usePageCopy();
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const on = localStorage.getItem("tenzo-theme") === "dark";
    setDark(on);
    document.getElementById("new2-root")?.classList.toggle("dark", on);
  }, []);
  const toggle = () => {
    const on = !dark;
    setDark(on);
    document.getElementById("new2-root")?.classList.toggle("dark", on);
    localStorage.setItem("tenzo-theme", on ? "dark" : "light");
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? copy.theme.toLight : copy.theme.toDark}
      aria-pressed={dark}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-primary hover:bg-muted"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

// Point-cloud hover: the symbol drifts apart into dots, then gathers back into the logo.
const SOLID_FACET: [number, number][] = [
  [32, 5],
  [8, 19],
  [8, 45],
  [32, 59],
];
const OUTLINE_FACET: [number, number][] = [
  [37, 10.5],
  [54, 20.5],
  [54, 43.5],
  [37, 53.5],
];

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function inside(poly: [number, number][], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      hit = !hit;
  }
  return hit;
}

type Dot = { x: number; y: number; dx: number; dy: number; d: number };

// Dots drift outward from the mark's centre: inner dots barely move, rim dots travel further.
function scatter(x: number, y: number, rnd: () => number, amt: number): Dot {
  const vx = x - 32;
  const vy = y - 32;
  const len = Math.hypot(vx, vy) || 1;
  const dist = (3 + rnd() * 4) * amt;
  const ang = (rnd() - 0.5) * 0.6;
  const nx = (vx / len) * dist;
  const ny = (vy / len) * dist;
  return {
    x,
    y,
    dx: +(nx * Math.cos(ang) - ny * Math.sin(ang)).toFixed(2),
    dy: +(nx * Math.sin(ang) + ny * Math.cos(ang)).toFixed(2),
    d: Math.round(rnd() * 140),
  };
}

function buildCloud(): Dot[] {
  const rnd = seeded(0x7e3);
  const dots: Dot[] = [];
  // even fill of the solid facet, on a jittered grid so the cloud stays tidy
  for (let gy = 7; gy < 59; gy += 5) {
    for (let gx = 9; gx < 33; gx += 5) {
      const x = gx + rnd() * 2.5;
      const y = gy + rnd() * 2.5;
      if (inside(SOLID_FACET, x, y)) dots.push(scatter(x, y, rnd, 0.9));
    }
  }
  // dots along the outlined facet
  const segs = OUTLINE_FACET.map((p, i) => {
    const q = OUTLINE_FACET[(i + 1) % OUTLINE_FACET.length]!;
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = segs.reduce((a, b) => a + b, 0);
  const n = 24;
  for (let i = 0; i < n; i++) {
    let t = (i / n) * total + rnd() * 1.5;
    let k = 0;
    while (t > (segs[k] ?? 0)) {
      t -= segs[k] ?? 0;
      k = (k + 1) % segs.length;
    }
    const a = OUTLINE_FACET[k]!;
    const b = OUTLINE_FACET[(k + 1) % OUTLINE_FACET.length]!;
    const f = t / (segs[k] || 1);
    dots.push(
      scatter(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, rnd, 1.6),
    );
  }
  return dots;
}

const CLOUD = buildCloud();

export function BrandLogo({href="#",onClick}:{href?:string;onClick?:MouseEventHandler<HTMLAnchorElement>} = {}) {
  const brand = useBrand();
  const [dissolving, setDissolving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const dissolve = () => {
    if (dissolving) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    setDissolving(true);
    timer.current = setTimeout(() => setDissolving(false), 260);
  };

  return (
    <a
      href={href}
      aria-label={brand}
      className="tenzo-mark font-serif text-xl sm:text-2xl"
      onClick={onClick}
      onMouseEnter={dissolve}
      onFocus={dissolve}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`h-6 w-6 sm:h-7 sm:w-7 text-lime${dissolving ? " is-dissolving" : ""}`}
      >
        <g className="tenzo-glyph">
          <path d="M32 5 8 19v26l24 14z" fill="currentColor" />
          <path
            d="M37 10.5 54 20.5v23L37 53.5z"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </g>
        <g className="tenzo-cloud">
          {CLOUD.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={1.4}
              fill="currentColor"
              style={
                {
                  "--dx": `${p.dx}px`,
                  "--dy": `${p.dy}px`,
                  "--d": `${p.d}ms`,
                } as CSSProperties
              }
            />
          ))}
        </g>
      </svg>
      <span className="tenzo-3d leading-none">{brand}</span>
    </a>
  );
}

const navLink =
  "whitespace-nowrap text-sm uppercase tracking-[0.08em] text-muted-foreground transition hover:text-foreground";

function LangToggle() {
  const { locale } = useLocale();
  const copy = usePageCopy();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale || pending) return;
    startTransition(async () => {
      await setNew2Locale(next);
      router.refresh();
    });
  }

  return (
    <div
      role="radiogroup"
      aria-label={copy.nav.language}
      className="inline-flex h-10 items-center rounded-full border border-border p-0.5"
      data-pending={pending ? "" : undefined}
    >
      {LANGS.map((item) => {
        const on = item.id === locale;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={pending}
            onClick={() => choose(item.id)}
            className={`h-9 rounded-full px-2 text-[11px] font-medium tracking-wide transition-colors sm:px-2.5 sm:text-xs ${
              on
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.code}
          </button>
        );
      })}
    </div>
  );
}

function SiteHeader() {
  const copy = usePageCopy();
  const [open, setOpen] = useState(false);
  const links = (
    <>
      {navItems(copy).map(([label, href]) => (
        <a
          key={href}
          href={href}
          className={navLink}
          onClick={() => setOpen(false)}
        >
          {label}
        </a>
      ))}
      <Link
        href="/mission-statement"
        className={navLink}
        onClick={() => setOpen(false)}
      >
        {copy.nav.about}
      </Link>
    </>
  );

  return (
    <header
      id="site-header"
      className="relative z-40 border-b border-border bg-background/80 backdrop-blur-md"
    >
      <div
        className={`flex h-16 items-center justify-between gap-3 sm:h-[4.5rem] ${pageShell}`}
      >
        <BrandLogo />
        <div className="flex items-center gap-2 sm:gap-3">
          <nav
            className="hidden items-center gap-5 xl:gap-7 lg:flex"
            aria-label={copy.nav.primary}
          >
            {links}
          </nav>
          <div className="flex items-center gap-2 lg:border-l lg:border-border lg:pl-4">
            <LangToggle />
            <ThemeToggle />
            <a
              href="#quote"
              className={`${btnPrimary} max-sm:hidden whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:text-sm`}
            >
              {copy.demo}
            </a>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border lg:hidden"
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((on) => !on)}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className="sr-only">
                {open ? copy.nav.menuClose : copy.nav.menuOpen}
              </span>
            </button>
          </div>
        </div>
      </div>
      {open ? (
        <nav
          id="site-menu"
          className={`flex flex-col items-start gap-4 border-t border-border py-4 lg:hidden ${pageShell}`}
          aria-label={copy.nav.primary}
        >
          {links}
          <a
            href="#quote"
            className={`${btnPrimary} sm:hidden`}
            onClick={() => setOpen(false)}
          >
            {copy.demo}
          </a>
        </nav>
      ) : null}
    </header>
  );
}

export default function Index() {
  const brand = useBrand();
  const copy = usePageCopy();
  const formTitle = COPY[useLocale().locale].form.title;
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="h-6" />

      <Hero />

      <Section id="park" className="!pt-12 md:!pt-16">
        <p className="mb-6 font-mono text-xs uppercase tracking-[0.14em] text-lime-strong sm:text-sm">
          {copy.park.kicker}
        </p>
        <h1 className="max-w-4xl overflow-x-clip text-5xl leading-[1.08] sm:text-6xl md:text-8xl">
          {copy.park.h1}{" "}
          <a href={`mailto:${DEMO_EMAIL}`} className="headline-link">
            <em>{copy.park.h1Em}</em>
          </a>
        </h1>
        <p className="mt-8 max-w-2xl text-lg text-muted-foreground">
          {copy.park.lead}
        </p>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground/80">
          {copy.park.sub}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#quote" className={btnPrimary}>
            {copy.demo} <ArrowRight className="h-4 w-4" />
          </a>
          <a href="#how" className={btnGhost}>
            {copy.park.how}
          </a>
        </div>
      </Section>

      <div className={`pb-20 pt-0 md:pb-28 ${pageShell}`}>
        <p className="eyebrow text-center">{copy.offers.eyebrow}</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {copy.offers.items.map(([t, d]) => (
            <div key={t} className="row-span-2 grid grid-rows-subgrid gap-y-4">
              <h3 className="flex h-full items-center justify-center text-center font-sans text-xl font-semibold leading-tight md:text-2xl">
                {t}
              </h3>
              <div className="h-full rounded-[18px] border border-border p-5">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {d}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-7 flex justify-center">
          <a href="#quote" className={btnPrimary}>
            {copy.demo} <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <Section className="!pt-0 md:!pt-0">
        <p className="eyebrow">{copy.why.eyebrow}</p>
        <h2 className="mt-4 text-3xl uppercase leading-[1.18] sm:text-4xl md:text-6xl">
          <em>{copy.why.title}</em>
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {copy.why.benefits.map(([t, d], i) => {
            const Icon = BENEFIT_ICONS[i];
            if (!Icon) return null;
            return (
            <div key={t} className="row-span-3 grid grid-rows-subgrid gap-y-4">
              <Icon className="mx-auto h-6 w-6 place-self-center text-primary" aria-hidden="true" />
              <h3 className="flex h-full items-center justify-center text-center font-sans text-xl font-semibold leading-tight md:text-2xl">
                {t}
              </h3>
              <div className="h-full rounded-[18px] border border-border bg-surface p-5">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {d}
                </p>
              </div>
            </div>
            );
          })}
        </div>
        <div className="mt-5 grid gap-6 rounded-3xl border border-border bg-surface px-8 py-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="eyebrow">{copy.why.suitable}</p>
            <p className="mt-2 font-sans font-semibold text-xl">
              {copy.why.suitableBody}
            </p>
          </div>
          <a href="#quote" className="shrink-0">
            <span className={btnPrimary}>
              {copy.demo} <ArrowRight className="h-4 w-4" />
            </span>
          </a>
        </div>
      </Section>

      <section
        className={`reveal scroll-mt-20 pb-20 pt-0 text-center md:pb-28 ${pageShell}`}
      >
        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl md:text-6xl">
          {copy.walk.title}
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          {copy.walk.body}
        </p>
      </section>

      <div id="walk" className={`scroll-mt-20 pb-6 ${pageShell}`}>
        <HomeDemoWalk className="h-[68vh] min-h-[420px] lg:h-[min(68vh,700px)]" />
      </div>

      <Section id="how">
        <h2 className="text-4xl md:text-6xl">{copy.how.title}</h2>
        <div className="mt-14 space-y-16 md:space-y-24">
          {copy.how.steps.map(([title, body], i) => (
            <div
              key={title}
              className="grid items-center gap-8 md:grid-cols-2 md:gap-16"
            >
              <div className={i % 2 ? "md:order-2" : ""}>
                <p className="eyebrow">
                  {copy.how.step} {i + 1}
                </p>
                <h3 className="mt-4 text-3xl md:text-5xl">{title}</h3>
                <p className="mt-4 max-w-md text-lg text-muted-foreground">
                  {body}
                </p>
              </div>
              <div
                className={`relative aspect-[4/3] overflow-hidden rounded-[24px] bg-surface ${i % 2 ? "md:order-1" : ""}`}
              >
                {STEP_VIDEO[i] ? (
                  <video
                    src={STEP_VIDEO[i]}
                    autoPlay
                    muted
                    loop
                    playsInline
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center font-sans font-semibold text-7xl text-foreground/15">
                    {i + 1}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <a href="#quote" className={`${btnPrimary} mt-16`}>
          {copy.demo} <ArrowRight className="h-4 w-4" />
        </a>
      </Section>

      <Section id="solutions" className="!pt-0 md:!pt-0">
        <h2 className="text-center text-4xl uppercase tracking-[-0.02em] md:text-6xl">
          <em>{copy.services.title}</em>
        </h2>
        <div className="mt-14 grid gap-6 md:mt-20 md:grid-cols-2 md:gap-8">
          <TwinCard
            name="Portal"
            tag={copy.services.portal.tag}
            line={copy.services.portal.line}
            body={copy.services.portal.body}
            cta={copy.services.portal.cta}
            image="/tenzo/images/Portal.webp"
          />
          <TwinCard
            name="Enterprise"
            tag={copy.services.lite.tag}
            line={copy.services.lite.line}
            body={copy.services.lite.body}
            cta={copy.services.lite.cta}
            image="/tenzo/images/Lite.webp"
            ghost
          />
        </div>
      </Section>

      <Section id="faq" className="!pt-0 md:!pt-0">
        <h2 className="text-4xl md:text-6xl">{copy.faq.title}</h2>
        <Accordion type="single" collapsible className="mt-10">
          {copy.faq.items.map(([q, a], i) => (
            <AccordionItem key={q} value={`f${i}`}>
              <AccordionTrigger className="py-5 text-left text-base">
                {q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section id="quote" className="!pt-0 md:!pt-0">
        <h2 className="text-4xl md:text-6xl">{formTitle}</h2>
        <div className="mt-10">
          <QuoteForm />
        </div>
      </Section>

      <div className={`pb-20 md:pb-28 ${pageShell}`}>
        <div className="reveal rounded-[32px] bg-surface px-6 py-16 text-center md:py-24">
          <h2 className="mx-auto max-w-3xl text-4xl sm:text-5xl md:text-6xl">
            {copy.close.line}
            <br />
            <em>{copy.close.em}</em>
          </h2>
          <a href="#quote" className={`${btnPrimary} mt-10`}>
            {copy.demo} <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <footer id="about" className="scroll-mt-20">
        <div className="hairline" />
        <div
          className={`grid gap-12 py-16 md:grid-cols-12 md:py-20 ${pageShell}`}
        >
          <div className="md:col-span-3">
            <p className="tenzo-mark font-sans font-semibold text-2xl leading-none">
              <span className="tenzo-3d">{brand}</span>
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {copy.footer.fine}
            </p>
          </div>
          <div className="md:col-span-3">
            <p className="text-xs uppercase tracking-[0.14em] font-medium text-gold">
              {copy.footer.explore}
            </p>
            <nav className="mt-5 flex flex-col gap-3">
              {navItems(copy).map(([l, h]) => (
                <a
                  key={h}
                  href={h}
                  className="text-sm text-muted-foreground transition hover:text-foreground"
                >
                  {l}
                </a>
              ))}
              <Link
                href="/mission-statement"
                className="text-sm text-muted-foreground transition hover:text-foreground"
              >
                {copy.nav.about}
              </Link>
              <a
                href="#quote"
                className="text-sm text-muted-foreground transition hover:text-foreground"
              >
                {copy.demo}
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}









