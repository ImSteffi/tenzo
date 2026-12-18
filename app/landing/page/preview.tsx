"use client";
// The front page in a frame, so it lays itself out for the room beside the panel. The real page is not changed: the
// look is only added to this copy.
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useDesign } from "../design";
import { deviceAt, devices, save, titleAt, useSaved } from "../saved";
import { liveTour } from "./live";
import { heroPhotos, photoParts, photoStyle } from "./photos";
import { snapScroll } from "./snap";
import { teamDeck, teamStyle } from "./team";
import { logoPicker, logoStyle } from "./logos";
import { heroPhone, heroPhoneStyle } from "./hands";

/** The front page's titles (app/new4/luxe/luxe.css, "display type"). The cities in the team's cards are not titles: they keep their size. */
const titles = ".lx .lx-hero-title, .lx .lx-rise:not(.lx-founder *), .lx .lx-chapters h2";

/** This document's @font-face rules for a font, with full addresses, so they work in the frame too. */
function fontFaces(family: string) {
  const bare = (name: string) => name.split(",")[0].replace(/["']/g, "").trim();
  const faces: string[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // another site's stylesheet
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule) || bare(rule.style.getPropertyValue("font-family")) !== bare(family)) continue;
      faces.push(rule.cssText.replace(/url\("?([^")]+)"?\)/g, (_, url) => `url("${new URL(url, sheet.href ?? location.href)}")`));
    }
  }
  return faces.join("\n");
}

/** What a click picks: the whole title, text or button, not a word inside it; a picture only where there is no text. */
const texts = `${titles}, h1, h2, h3, p, a, button, li`;
const pictures = "img, video";

/** Looks through every layer under the pointer: the front page has see-through ones lying over its text. */
function elementAt(doc: Document, x: number, y: number) {
  const layers = doc.elementsFromPoint(x, y).filter(el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
  for (const kind of [texts, pictures]) {
    for (const layer of layers) {
      const el = layer.closest(kind);
      if (el) return el;
    }
  }
  return null;
}

/** Wording being tried out, by where it goes on the front page. Only the preview says this; luxe.tsx is unchanged. */
const wording = {
  ".lx-hero-title .lx-line:nth-child(1) > span": "Present Your Properties",
  ".lx-hero-title .lx-line:nth-child(2) > span": "to International Clients",
  ".lx-hero-foot p": "A 3D tour made from your photos lets buyers and tenants explore it online.",
  ".lx-anywhere-title .lx-line:nth-child(1) > span": "Virtual showings",
  ".lx-anywhere-title .lx-line:nth-child(2) > span": "anytime, anywhere",
};

/** "Get started!" is Login here, in the bar at the top and the phone's at the bottom, and goes to the 3D platform. */
const logins = ".lx-nav > .lx-btn, .lx-bar";
const platform = "https://app.tenzo.ee/";

/** The tour across the whole width, under the buyer's phone ("Walk through this home"). Hidden for now; false brings it back. */
export const hideTour = true;

/** Layout being tried out, the same way. The showings and the tour are two rows that are on the screen together. First the title and the buyer's phone on its
    side, then the tour across the whole width, as tall as the phone leaves room for. --phone is the most the phone takes. */
const layout = `
  /* The logo stands alone, without the slogan. */
  .lx .lx-tag, .lx .lx-loader-tag { display: none; }
  /* Login is always on the screen. (On a phone it is in the bottom bar between the hero and the form, and at the top before and after.) */
  .lx .lx-nav:is(:not([data-solid="true"]), [data-past]) .lx-btn { opacity: 1; visibility: visible; }
  @media (min-width: 861px) { .lx .lx-nav .lx-btn.lx-btn { opacity: 1; visibility: visible; } }
  .lx { --space: clamp(20px, 5svh, 56px); --phone: min(calc((100svh - 96px - 3 * var(--space)) / 2), 22vw, 300px); }
  /* The 69% has a screen of its own, as the scroll stops at it. */
  .lx .lx-open-section { display: grid; align-content: center; min-height: 100svh; }
  .lx .lx-anywhere { padding: calc(2 * var(--space)) 0 calc(var(--space) / 2); }
  .lx .lx-demo {
    padding: calc(var(--space) / 2) max(var(--gutter), calc((100% - 1360px) / 2)) var(--space);
    scroll-margin-top: calc(96px + 1.5 * var(--space) + var(--phone));
  }
  .lx .lx-demo-head, .lx .lx-demo-chip { display: none; }
  .lx .lx-demo-scale { width: 100%; transform: none; }
  .lx .lx-demo-frame:not([data-full]) { aspect-ratio: 16 / 9; max-height: calc(100svh - 96px - 3 * var(--space) - var(--phone)); border-radius: 20px; }

  .lx .lx-anywhere-grid { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .lx .lx-anywhere-title .lx-line > span { white-space: nowrap; }
  .lx .lx-anywhere-title .lx-line:nth-child(2) { color: var(--lime); }
  .lx .lx-anywhere-title .lx-line:nth-child(n + 3) { display: none; }

  .lx .lx-phone { justify-self: end; width: 100%; margin: 0; }
  .lx .lx-phone::before { inset: -45% -18%; }
  .lx .lx-phone-body { aspect-ratio: 19.5 / 9; border-radius: 6.4% / 14%; }
  .lx .lx-phone-body::before, .lx .lx-phone-body::after { width: auto; height: 1.3%; }
  .lx .lx-phone-body::before { inset: auto auto -1% 26%; width: 12%; }
  .lx .lx-phone-body::after { inset: -1% auto auto 20%; width: 18%; }
  .lx .lx-phone-bezel { padding: 1.6%; border-radius: 6.4% / 14%; }
  .lx .lx-phone-screen { border-radius: 5.2% / 11.5%; }
  .lx .lx-phone-island { left: 3%; top: 36.5%; width: 3.3%; height: 27%; }

  /* The photo steps come right under the tour. Their stage is a whole screen with its pictures in the middle, so it is drawn
     up by the empty part above them (--above: where components/ScanStory puts their top), and the tour leaves over it. */
  @media (min-width: 861px) {
    .lx .lx-demo { position: relative; z-index: 1; }
    .lx .lx-chapters {
      --above: calc(51svh - min(12.4vw, 26svh) - 32px - 0.375 * min(12.5vw - 9px, 190px));
      margin-top: calc(-1 * var(--above)); scroll-margin-top: calc(-1 * var(--above));
    }
    /* Beside the pictures the titles stand halfway down. "We make it walkable" is one row above the phone, which is in the middle. */
    .lx .lx-chapters-texts { position: static; }
    .lx .lx-chapters-texts article { inset: 0; display: grid; align-content: center; }
    .lx .lx-chapters-texts article[data-ch="1"] { inset: 0 auto 75% 0; width: min(100vw - 2 * var(--gutter), 1360px); align-content: end; text-align: center; }
    .lx .lx-chapters-texts article[data-ch="1"] br { display: none; }
    .lx .lx-chapters-texts article[data-ch="1"] h2 span { margin-left: 0.25em; }
  }
  /* "Share it everywhere" and the form are one screen. The form's section is drawn up over the last screen of the photo steps, so
     its card rides in while that step is held: beside the title and the devices, or under them on a phone and a tablet. */
  .lx .lx-quote { position: relative; z-index: 3; background: none; pointer-events: none; }
  .lx .lx-quote-form { position: static; pointer-events: auto; }
  .lx .lx-quote-copy { display: none; }
  .lx .lx-quote .q3-card { background: var(--night); }
  .lx .lx-quote-grid { display: block; }
  @media (min-width: 861px) {
    .lx .lx-quote { display: grid; align-content: center; min-height: 100svh; margin-top: -100svh; padding: 88px 0 24px; }
    .lx .lx-quote-form { width: var(--sc-card, 480px); margin-left: auto; }
    .lx .lx-chapters-texts article[data-ch="2"] { inset: 0 0 calc(100% - var(--sc-top, 45svh) + clamp(20px, 4.5svh, 52px)); align-content: end; }
  }
  @media (max-width: 860px) {
    .lx .lx-quote { margin-top: calc(var(--sc-foot, 58svh) + 24px - 100svh); scroll-margin-top: calc(var(--sc-foot, 58svh) + 24px); }
    .lx .lx-quote-form { max-width: 560px; margin-inline: auto; }
  }
  /* The question card is low, so the title over it has room: no "Step 1 of 3", and on a phone less air inside. */
  .lx .q3-step { display: none; }
  @media (max-width: 860px) {
    .lx .q3-card { padding: 16px 16px 16px; }
    .lx .q3-dots { margin-bottom: 14px; }
    .lx .q3-card :is(h2, h3, legend) { font-size: 20px; white-space: nowrap; margin-bottom: 10px; }
    .lx .q3-options { gap: 8px; }
    .lx .q3-options > * { min-height: 0; height: 44px; padding-block: 0; }
  }
  /* The team: "The team" alone, and no lines between the people. */
  .lx .lx-founders-title .lx-line:nth-child(n + 2) { display: none; }
  .lx .lx-founder + .lx-founder { border: 0; }
  .lx .lx-founder .lx-founder-text .lx-rise { font-size: 20px; line-height: 1.1; text-transform: none; }
  /* The team and the footer are the last screen together. The title stands on the left, in one row with the people. */
  @media (min-width: 861px) {
    .lx .lx-founders {
      display: grid; grid-template-columns: auto minmax(0, 1fr); align-content: center; column-gap: clamp(24px, 4vw, 72px);
      min-height: 52svh; padding: 72px max(var(--gutter), calc((100% - 1360px) / 2)) 0;
    }
    .lx .lx-founders > .lx-wrap { width: auto; max-width: none; margin: 0; padding: 0; }
    .lx .lx-founders .lx-rise.lx-founders-title { margin: 0; white-space: nowrap; }
    .lx .lx-founders-grid { gap: clamp(16px, 2.4vw, 40px); }
    .lx .lx-founder, .lx .lx-founder + .lx-founder { gap: clamp(12px, 1.6vw, 24px); padding: 0; }
    .lx .lx-footer { display: flex; flex-direction: column; justify-content: space-between; min-height: 48svh; padding: clamp(28px, 4svh, 48px) 0 24px; }
    .lx .lx-footer-top { gap: 16px; }
    .lx .lx-footer-mark { margin-top: 16px; font-size: min(19vw, 26svh); }
    .lx .lx-footer-legal { margin-top: 16px; }
  }
  /* Where the three stand side by side their cards take all the room there is: large portraits, and names as large as fit beside them. */
  @media (min-width: 1280px) {
    .lx .lx-founders { column-gap: clamp(24px, 3vw, 48px); }
    .lx .lx-founders-grid { gap: clamp(16px, 1.8vw, 28px); }
    .lx .lx-founder, .lx .lx-founder + .lx-founder { gap: clamp(14px, 1.2vw, 18px); }
    .lx .lx-founders .lx-portrait-img { width: min(11vw, 26svh, 176px); }
    .lx .lx-founder-name strong { font-size: min(28px, 16cqi); }
  }
  /* Longer, so there is time to walk while the phone is large. */
  .lx .lx-chapters { height: 440svh; }
  @media (max-width: 599px) {
    .lx .lx-demo { scroll-margin-top: calc(100svh - 56vw - 2 * var(--space)); }
  }
  @media (min-width: 600px) {
    .lx .lx-phone { max-width: calc(var(--phone) * 19.5 / 9); }
    .lx .lx-anywhere-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 64px); }
  }${hideTour ? `
  /* The tour across the width is hidden for now (15 Dec 2026): the title and the buyer's phone have their screen alone. */
  .lx .lx-demo { display: none; }
  .lx { --phone: min(calc(100svh - 96px - 4 * var(--space)), 26vw, 420px); }
  .lx .lx-anywhere { display: grid; align-content: center; min-height: 100svh; padding: 96px 0 var(--space); }
  .lx .lx-chapters.lx-chapters { margin-top: 0; scroll-margin-top: 0; }` : ""}`;
/** The same walk through the flat, filmed wide. */
const film = "/scenes/lxflatwide";

function reword(doc: Document | null | undefined) {
  // Only once React runs the page (it then sets data-ready): before that it would put its own words back.
  if (!doc?.querySelector(".lx[data-ready]")) return false;
  let changed = false;
  for (const [path, text] of Object.entries(wording)) {
    const el = doc.querySelector(path);
    if (!el || el.textContent === text) continue;
    el.textContent = text;
    changed = true;
  }
  for (const el of doc.querySelectorAll<HTMLAnchorElement>(logins)) {
    if (el.textContent === "Login" && el.href === platform) continue;
    el.textContent = "Login";
    el.href = platform;
    el.target = "_top"; // out of the frame
    changed = true;
  }
  // The footer's pill logo, large, in place of the name at its foot, with a picker of generated logos (./logos).
  if (logoPicker(doc)) changed = true;
  if (heroPhone(doc)) changed = true;
  // The first question, short enough for one line. (The card's other questions come in the same place.)
  for (const el of doc.querySelectorAll(".q3-card :is(h2, h3, legend, p)")) if (/^what are you selling\?$/i.test(el.textContent ?? "")) el.textContent = "Property type?";
  // The photo steps: the phone comes to the middle with the tour on it, then goes beside the computer (components/ScanStory).
  doc.querySelector<HTMLElement>(".lx-chapters")?.setAttribute("data-glide", "true");
  const video = doc.querySelector<HTMLVideoElement>(".lx-phone video");
  if (video && !video.src.endsWith(`${film}.mp4`)) {
    video.poster = `${film}.webp`;
    video.src = `${film}.mp4`;
  }
  // Sizes are first given here too, for the same reason.
  return changed || !doc.querySelector("[data-sized]");
}

/** A style element of ours in the page, made on first use. Written only on a change, so fonts are not loaded again. */
function write(doc: Document, id: string, css: string) {
  let style = doc.getElementById(id);
  if (!style) {
    style = doc.createElement("style");
    style.id = id;
    doc.head.append(style);
  }
  if (style.textContent !== css) style.textContent = css;
}

/** How much an element has to shrink for its longest word, or the picture, to fit the width it has. 1 if it fits. */
function widthFit(el: Element) {
  let fit = 1;
  for (const box of [el, ...el.querySelectorAll("*")]) {
    // A pixel of difference is rounding. Elements inside a line of text have no width of their own (0).
    if (box.clientWidth && box.scrollWidth > box.clientWidth + 1) fit = Math.min(fit, box.clientWidth / box.scrollWidth);
  }
  if (el.matches(pictures) && el.parentElement) {
    fit = Math.min(fit, el.parentElement.getBoundingClientRect().width / el.getBoundingClientRect().width);
  }
  return fit;
}

/** Whether the hero's text stays below the logo, and below the row of photographs where that is at the top. */
function heroFits(doc: Document) {
  const copy = doc.querySelector<HTMLElement>(".lx-hero-copy");
  const strip = doc.querySelector<HTMLElement>(".lx-strip");
  const nav = doc.querySelector<HTMLElement>(".lx-nav");
  if (!copy) return true;
  const stripOnTop = strip && strip.offsetTop < doc.documentElement.clientHeight / 2;
  const top = stripOnTop ? strip.offsetTop + strip.offsetHeight : (nav?.offsetHeight ?? 0);
  return copy.offsetTop >= top + 12;
}

const handleWidth = 18; // as in landing.css
const narrowest = 320;
/** A phone's page is shown as tall as a phone: an iPhone screen is 390 by 844. */
const phoneShape = 844 / 390;

function pathTo(el: Element): string {
  const parent = el.parentElement;
  if (!parent || el.tagName === "BODY") return "body";
  return `${pathTo(parent)} > :nth-child(${[...parent.children].indexOf(el) + 1})`;
}

export default function Preview() {
  const { sizes, title, width, shown } = useSaved();
  const room = useRef<HTMLDivElement>(null);
  const grab = useRef<number | null>(null);
  /** How much each element was shrunk to fit, by path. */
  const fits = useRef<Record<string, number>>({});
  const [shrunk, setShrunk] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const { font, weight, values, capitals } = useDesign();

  // Every size for the width on screen: the main title's, the other titles in proportion to it, and the single elements'.
  // Whatever does not fit is then made smaller, so the page holds at every width.
  const resize = useCallback(() => {
    const doc = frame.current?.contentDocument;
    const pageWidth = frame.current?.clientWidth;
    const main = doc?.querySelector(".lx-hero-title");
    if (!doc?.querySelector(".lx[data-ready]") || !pageWidth || !main) return;
    write(doc, "design-sizes", "");
    const scale = titleAt(title, pageWidth) / parseFloat(getComputedStyle(main).fontSize);
    const own = sizes[deviceAt(pageWidth)];
    const sized = [...doc.querySelectorAll(titles)].map(el => ({ el, path: pathTo(el), zoom: scale, least: 0 }));
    for (const [path, percent] of Object.entries(own)) {
      const known = sized.find(s => s.path === path);
      const el = doc.querySelector(path);
      if (known) known.zoom *= percent / 100;
      else if (el) sized.push({ el, path, zoom: percent / 100, least: Math.min(1, 100 / percent) });
    }
    // Marked by number, as a path can come to mean another element (the opening screen is taken out once it has played).
    doc.querySelectorAll("[data-sized]").forEach(el => el.removeAttribute("data-sized"));
    sized.forEach((s, i) => s.el.setAttribute("data-sized", String(i)));
    const fit: Record<string, number> = {};
    const apply = () => write(doc, "design-sizes", sized.map((s, i) => `[data-sized="${i}"] { zoom: ${s.zoom * (fit[s.path] ?? 1)} !important; }`).join("\n"));
    apply();
    for (const { el, path, least } of sized) {
      const by = widthFit(el);
      if (by < 1) fit[path] = Math.max(least, by * 0.99);
    }
    apply();
    const hero = sized.filter(s => s.el.closest(".lx-hero-copy"));
    for (let i = 0; i < 40 && !heroFits(doc); i++) {
      for (const { path, least } of hero) fit[path] = Math.max(least, (fit[path] ?? 1) * 0.96);
      apply();
    }
    fits.current = fit;
    const mainFit = fit[pathTo(main)];
    save({ most: mainFit ? Math.floor(titleAt(title, pageWidth) * mainFit) : null });
    setShrunk((picked ? fit[picked] : mainFit) !== undefined);
  }, [title, sizes, picked]);

  const dress = useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc?.head) return;
    write(doc, "design", `${font.css ? `@import url("${font.css}");` : fontFaces(font.family)}
      .lx { --display: ${font.family}, sans-serif !important; }
      ${titles} {
        font-weight: ${weight} !important;
        letter-spacing: ${values.spacing / 100}em !important;
        word-spacing: normal !important;
        line-height: ${values.leading / 100} !important;
        text-transform: ${capitals ? "uppercase" : "none"} !important;
      }`);
    write(doc, "design-layout", layout);
    write(doc, "design-photos", photoStyle);
    write(doc, "design-team", teamStyle);
    write(doc, "design-logo", logoStyle);
    write(doc, "design-hero-phone", heroPhoneStyle);
    write(doc, "design-picked", picked ? `${picked} { outline: 2px solid #b0fc38 !important; outline-offset: 4px; }` : "");
    resize();
  }, [font, weight, values, capitals, picked, resize]);

  // A click picks an element instead of using it. While one is picked the arrows size it: up and down by 1%, right and
  // left by 10%. Esc lets go, and the arrows are the panel's again.
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    const inner = frame.current?.contentWindow;
    if (!inner) return;
    const onClick = (e: MouseEvent) => {
      // Login works as on the real page, the hero's photographs open, and the logo picker steps.
      if ((e.target as Element).closest(`${logins}, ${photoParts}, .lx-toggle`)) return;
      e.preventDefault();
      e.stopPropagation();
      const el = elementAt(inner.document, e.clientX, e.clientY);
      setPicked(el ? pathTo(el) : null);
    };
    const onKey = (e: KeyboardEvent) => {
      const by = { ArrowUp: 1, ArrowDown: -1, ArrowRight: 10, ArrowLeft: -10 }[e.key];
      if (!picked || e.ctrlKey || e.metaKey || e.altKey || (!by && e.key !== "Escape")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!by) return setPicked(null);
      // One that was shrunk to fit cannot grow, and gets smaller from the size it is seen at.
      const fit = fits.current[picked] ?? 1;
      if (fit < 1 && by > 0) return;
      const device = deviceAt(inner.innerWidth);
      const percent = Math.round((sizes[device][picked] ?? 100) * fit) + by;
      save({ sizes: { ...sizes, [device]: { ...sizes[device], [picked]: Math.min(500, Math.max(10, percent)) } } });
    };
    // With nothing picked, keys pressed in the page go on to the panel, so the fonts can always be stepped through.
    const onInnerKey = (e: KeyboardEvent) => {
      // A photograph is open: Esc closes it, and Enter is its button's.
      // (and the arrows on the logo picker are its own)
      if (inner.document.querySelector("dialog[open]") || (e.key === "Enter" && (e.target as Element).closest(photoParts))) return;
      if ((e.target as Element).closest?.(".lx-toggle")) return;
      if (picked) return onKey(e);
      const undoing = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z";
      if (!undoing && !/^(Arrow|Escape$|Enter$)/.test(e.key)) return;
      e.preventDefault();
      const { key, ctrlKey, metaKey, altKey, shiftKey, repeat } = e;
      window.dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey, metaKey, altKey, shiftKey, repeat, cancelable: true }));
    };
    // A click on the panel lets go of the element, which gives the arrows back to the panel.
    const onPanel = (e: globalThis.PointerEvent) => {
      if (e.target instanceof Element && e.target.closest(".landing-bar")) setPicked(null);
    };
    window.addEventListener("pointerdown", onPanel, true);
    inner.addEventListener("click", onClick, true);
    inner.addEventListener("keydown", onInnerKey, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      inner.removeEventListener("click", onClick, true);
      window.removeEventListener("pointerdown", onPanel, true);
      inner.removeEventListener("keydown", onInnerKey, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [picked, sizes, loads]);

  useEffect(() => {
    const inner = frame.current?.contentWindow;
    // Also before the first load is heard of: the page can be there before React listens.
    if (inner) return snapScroll(inner);
  }, [loads]);
  useEffect(() => {
    const inner = frame.current?.contentWindow;
    if (inner) return heroPhotos(inner);
  }, [loads]);
  useEffect(() => {
    const inner = frame.current?.contentWindow;
    if (inner) return teamDeck(inner);
  }, [loads]);
  // The live 3D scan in every place (live/index.ts); it falls back to the films by itself. /landing/page?films shows the films;
  // ?hands=<name> holds the hero phone in a hands splat (public/landing/hands/<name>.sog).
  useEffect(() => {
    const inner = frame.current?.contentWindow;
    const asked = new URLSearchParams(location.search);
    if (inner && !asked.has("films")) return liveTour(inner, asked.get("hands"));
  }, [loads]);

  // Again whenever the look or the room for the page changes.
  useEffect(() => {
    const measure = () => {
      const now = frame.current?.clientWidth;
      if (now) save({ shown: now });
      dress();
    };
    measure();
    const watch = new ResizeObserver(measure);
    if (frame.current) watch.observe(frame.current);
    // A font takes up its own room only once it has loaded.
    const letters = frame.current?.contentDocument?.fonts;
    letters?.addEventListener("loadingdone", resize);
    // The opening screen leaving shifts the paths the sizes are kept by.
    const parts = new MutationObserver(resize);
    const root = frame.current?.contentDocument?.querySelector(".lx");
    if (root) parts.observe(root, { childList: true });
    return () => {
      watch.disconnect();
      parts.disconnect();
      letters?.removeEventListener("loadingdone", resize);
    };
  }, [dress, resize, loads, width]);

  useEffect(() => () => save({ shown: null, most: null }), []);

  // Looked at again and again, as the frame can load a page anew at any time.
  useEffect(() => {
    const timer = setInterval(() => {
      // From the first moment, so the opening screen does not show the slogan.
      const doc = frame.current?.contentDocument;
      if (doc?.head) write(doc, "design-layout", layout);
      if (reword(frame.current?.contentDocument)) resize();
    }, 100);
    return () => clearInterval(timer);
  }, [resize]);

  const isPhone = width !== null && deviceAt(width) === "phone";

  // The handle on the page's right edge: dragged left it narrows the page, back to the edge it fills the room again.
  function drag(e: PointerEvent) {
    if (grab.current === null || !room.current) return;
    const { left, width: all } = room.current.getBoundingClientRect();
    const next = Math.round(e.clientX - left - grab.current);
    save({ width: next >= all - handleWidth ? null : Math.max(narrowest, next) });
  }

  return (
    <div ref={room} className="landing-room">
      <iframe
        ref={frame}
        className={isPhone ? "landing-preview is-phone" : "landing-preview"}
        style={{ width: width ?? undefined, height: isPhone ? Math.round(width * phoneShape) : undefined }}
        src="/"
        title="Landing page"
        onLoad={() => { dress(); setLoads(n => n + 1); }}
      />
      <div
        className="landing-handle"
        title="Drag to change the width, double-click for full width"
        onPointerDown={e => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = e.clientX - e.currentTarget.getBoundingClientRect().left;
        }}
        onPointerMove={drag}
        onPointerUp={() => { grab.current = null; }}
        onPointerCancel={() => { grab.current = null; }}
        onDoubleClick={() => save({ width: null })}
      >
        <output>{shown}{isPhone && ` × ${Math.round(width * phoneShape)}`} px · {devices[deviceAt(shown ?? 0)].label}{shrunk && " · as large as fits"}</output>
      </div>
    </div>
  );
}
