// The photographs in the hero's corner, tried out only in the preview: one under the pointer grows, and a click opens it in a
// card over the page. The front page (app/new4/luxe/HeroLoop.tsx) draws them itself every frame, so these are buttons of our
// own lying exactly over its row, each with the same photograph.
import { PHOTOS, SHUTTER } from "@/app/new4/luxe/hero-loop";

/** This long (s) after it was taken a photograph has come to its place in the row. */
const put = 1.15;
/** A click on one of these is for them, and does not pick an element to size (preview.tsx). */
export const photoParts = ".lp-photo, .lp-card";

export const photoStyle = `
  .lp-photos { z-index: 5; }
  .lp-photo { position: relative; padding: 0; border: 0; background: none; opacity: 0; visibility: hidden; outline: none; transition: opacity 0.4s, visibility 0s 0.4s; }
  .lp-photo[data-up] { opacity: 1; visibility: visible; pointer-events: auto; transition: none; }
  /* (only the picture grows, not the button, so the one beside it can still be pointed at) */
  .lp-photo img { display: block; width: 100%; height: 100%; object-fit: cover; pointer-events: none; transform-origin: 50% 100%; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.25s, box-shadow 0.25s; }
  .lp-photo:last-child img { transform-origin: 100% 100%; }
  .lp-photo:focus-visible { z-index: 1; }
  .lp-photo:focus-visible img { outline: 2px solid #b0fc38; outline-offset: 2px; }
  @media (hover: hover) {
    .lp-photo:hover { z-index: 2; }
    .lp-photo:hover img { transform: scale(1.8); border-radius: 5px; box-shadow: 0 12px 32px rgba(1, 1, 13, 0.55); }
    .lp-photo:active img { transform: scale(1.74); }
  }
  @media (max-width: 860px) { .lp-photo img { transform-origin: 50% 0; } .lp-photo:first-child img { transform-origin: 0 0; } .lp-photo:last-child img { transform-origin: 100% 0; } }

  .lp-card { position: fixed; inset: 0; margin: auto; width: min(1100px, calc(100vw - 40px), calc((100svh - 80px) * 4 / 3)); height: fit-content; max-width: none; max-height: none; padding: 0; border: 0; border-radius: 20px; overflow: hidden; background: #01010d; box-shadow: 0 30px 90px rgba(0, 0, 0, 0.6); }
  .lp-card::backdrop { background: rgba(1, 1, 13, 0.78); }
  .lp-card img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
  .lp-card button { position: absolute; right: 14px; top: 14px; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; corner-shape: round; background: rgba(1, 1, 13, 0.75); color: #fff; transition: background-color 0.2s, color 0.2s; }
  .lp-card button:focus-visible { outline: 2px solid #b0fc38; outline-offset: 2px; }
  @media (hover: hover) { .lp-card button:hover { background: #b0fc38; color: #01010d; } }
  @media (prefers-reduced-motion: no-preference) {
    .lp-card[open] { animation: lp-in 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
    .lp-card[open]::backdrop { animation: lp-fade 0.2s; }
  }
  @media (prefers-reduced-motion: reduce) { .lp-photo img { transition: none; } }
  @keyframes lp-in { from { opacity: 0; transform: scale(0.95); } }
  @keyframes lp-fade { from { opacity: 0; } }`;

/** Puts them on the page once React runs it, and keeps them in time with the film. */
export function heroPhotos(page: Window) {
  const doc = page.document;
  const lenis = () => (page as Window & { __lxLenis?: { stop(): void; start(): void } | null }).__lxLenis;
  const still = page.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let row: HTMLElement | null = null, card: HTMLDialogElement | null = null;

  const add = (stage: Element) => {
    card = doc.createElement("dialog");
    card.className = "lp-card";
    const large = doc.createElement("img"), close = doc.createElement("button");
    close.type = "button";
    close.ariaLabel = "Close";
    close.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>`;
    card.append(large, close);
    const box = card;
    close.addEventListener("click", () => box.close());
    // beside the card is the dialog's backdrop, and a click there is on the dialog itself
    box.addEventListener("click", e => { if (e.target === box) box.close(); });
    // the page stands still under it
    box.addEventListener("close", () => lenis()?.start());

    row = doc.createElement("div");
    row.className = "lx-strip lp-photos"; // in the same place as the front page's own row
    PHOTOS.forEach(({ src }, i) => {
      const button = doc.createElement("button"), small = doc.createElement("img");
      button.type = "button";
      button.className = "lx-slot lp-photo";
      button.ariaLabel = `Open photo ${i + 1} of ${PHOTOS.length}`;
      small.src = src;
      small.alt = "";
      button.append(small);
      button.addEventListener("click", () => {
        large.src = src;
        large.alt = `Photo ${i + 1} of ${PHOTOS.length}, taken in the living room`;
        lenis()?.stop();
        box.showModal();
      });
      row!.append(button);
    });
    stage.append(row);
    doc.querySelector(".lx")?.append(box);
  };

  const timer = page.setInterval(() => {
    const stage = doc.querySelector(".lx[data-ready] .lx-hero-stage"), film = doc.querySelector<HTMLVideoElement>(".lx-loop-film");
    if (!stage || !film) return;
    if (!row?.isConnected) add(stage);
    // Each is there from when it was taken until the film begins again. Those being looked at stay.
    const held = row!.matches(":hover, :has(:focus-visible)") || !!card?.open;
    [...row!.children].forEach((button, i) => {
      const up = still || film.currentTime > SHUTTER[i] + put;
      if (up) button.setAttribute("data-up", "");
      else if (!held) button.removeAttribute("data-up");
    });
  }, 50);

  return () => {
    page.clearInterval(timer);
    if (card?.open) lenis()?.start();
    row?.remove();
    card?.remove();
  };
}
