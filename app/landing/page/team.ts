// The team as one row across the screen, tried out only in the preview: the person under the pointer (or tapped) opens wide
// and the others narrow to a slice of their portrait. Arriving at the team, it shows Steven, then Frederik, then Veronica, and
// then the three of them again. The front page's own cards (app/new4/luxe/luxe.tsx) are used: only this copy is restyled.

/** How long (ms) each person is shown on arrival. */
const each = 1100;

export const teamStyle = `
  .lx .lx-founders-grid[data-deck] {
    display: flex; gap: 0; width: 100%; max-width: none;
    height: clamp(240px, 38svh, 460px); margin: 0; padding: 0;
  }
  .lx [data-deck] .lx-founder, .lx [data-deck] .lx-founder + .lx-founder {
    position: relative; display: block; flex: 1 1 0; min-width: 0; margin: 0; padding: 0; border: 0;
    border-radius: 18px; overflow: hidden; cursor: pointer; outline: none;
    transition: flex-grow 0.75s cubic-bezier(0.65, 0, 0.35, 1), margin-left 0.75s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.5s 0.2s;
  }
  /* (the space between them is the cards' own, so one not yet come in takes none) */
  .lx [data-deck] .lx-founder + .lx-founder { margin-left: clamp(8px, 1vw, 14px); }
  .lx [data-deck][data-open] .lx-founder[data-on] { flex-grow: 4; }
  /* On arrival the people come in one by one: those still to come take no room. */
  .lx [data-deck] .lx-founder.lx-founder[data-later] { flex-grow: 0; margin-left: 0; opacity: 0; transition-delay: 0s; }
  .lx [data-deck][data-intro] .lx-founder { cursor: default; }
  .lx [data-deck] .lx-founder:focus-visible { outline: 2px solid #b0fc38; outline-offset: 3px; }
  /* The portrait keeps the width of a third of the row: a narrowed card shows a slice of it round the face, and the open
     one has it on its left, with the words on the dark to its right. */
  .lx .lx-founders-grid[data-deck] { container-type: inline-size; }
  .lx [data-deck] .lx-portrait-img, .lx .lx-founders [data-deck] .lx-portrait-img {
    position: absolute; top: 0; bottom: 0; left: 0; width: min(100%, 34cqw); height: 100%; aspect-ratio: auto; border-radius: 0;
  }
  /* Open, its right edge fades into the dark, coming and going with the card. */
  .lx [data-deck] .lx-portrait-img::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 55%, #0b0b18); opacity: 0; transition: opacity 0.6s; pointer-events: none; }
  .lx [data-deck] .lx-founder[data-on] .lx-portrait-img::after { opacity: 1; }
  .lx [data-deck] .lx-founder { background: #0b0b18; }
  .lx [data-deck] .lx-portrait-img img { object-position: 50% 22%; }
  /* Dark at the foot, so the words over the portrait can be read. */
  .lx [data-deck] .lx-founder::after { content: ""; position: absolute; inset: 40% 0 0; background: linear-gradient(transparent, rgba(1, 1, 13, 0.85)); pointer-events: none; }
  .lx [data-deck] .lx-founder-text {
    position: absolute; z-index: 1; left: clamp(14px, 1.6vw, 28px); bottom: clamp(14px, 1.6vw, 26px);
    width: min(440px, 31cqw); gap: 14px; justify-content: flex-end; pointer-events: none;
  }
  /* The words never jump: their place, width and size change at once, and teamDeck glides each word from where it was
     (flip). Open, they stand to the right of the portrait. */
  .lx [data-deck] .lx-founder[data-on] .lx-founder-text { left: calc(34cqw + clamp(20px, 2.4vw, 40px)); }
  .lx [data-deck] .lx-founder-name strong .lx-word { display: inline-block; transform-origin: 0 0; font-size: inherit; color: inherit; }
  .lx [data-deck] .lx-founder-text > *, .lx [data-deck] .lx-founder-name > span { transform-origin: 0 0; }
  .lx [data-deck] .lx-founder-text .lx-rise { font-size: 18px; }
  /* The page's own rise of the city on first sight would play again over the arrival: here the words are simply there. */
  .lx [data-deck] .lx-founder-text :is(.lx-rise, .lx-line, .lx-line > span) { transform: none !important; opacity: 1 !important; clip-path: none !important; transition: none !important; animation: none !important; }
  .lx [data-deck] .lx-founder-country { margin-top: 4px; font-size: 12px; }
  .lx [data-deck] .lx-founder-name strong { font-size: clamp(18px, 1.7vw, 26px); }
  .lx [data-deck] .lx-founder[data-on] .lx-founder-name strong { font-size: clamp(24px, 2.6vw, 40px); }
  /* The title over the row, which then has the whole width. */
  @media (min-width: 861px) {
    .lx .lx-founders:has([data-deck]) { grid-template-columns: minmax(0, 1fr); row-gap: clamp(16px, 2.4svh, 28px); }
    /* Narrowed, the words stay over the portrait's foot, as wide as the card (1 of 6 parts of the row) less its margins. */
    .lx [data-deck][data-open] .lx-founder:not([data-on]) .lx-founder-text {
      width: calc((100cqw - 2 * clamp(8px, 1vw, 14px)) / 6 - 2 * clamp(14px, 1.6vw, 28px));
    }
    .lx [data-deck][data-open] .lx-founder:not([data-on]) .lx-founder-name strong { font-size: clamp(15px, 1.25vw, 20px); }
  }
  @media (max-width: 860px) {
    .lx .lx-founders-grid[data-deck] { width: auto; height: min(62svh, 130vw); margin-inline: var(--gutter); }
    /* A phone's open card is tall and narrow: there the portrait fills it, and the words lie over its foot. */
    .lx [data-deck] .lx-founder[data-on] .lx-portrait-img { width: 100%; }
    .lx [data-deck] .lx-founder[data-on] .lx-portrait-img::after { opacity: 0; }
    .lx [data-deck] .lx-founder[data-on] .lx-founder-text { left: clamp(14px, 1.6vw, 28px); }
    /* (as wide as the open card, 5 of 7 parts of the row, less its margins) */
    .lx [data-deck] .lx-founder-text { width: min(300px, calc(500cqw / 7 - 36px)); transition: opacity 0.35s 0.25s; }
    .lx [data-deck][data-open] .lx-founder[data-on] { flex-grow: 5; }
    /* A phone's narrowed card is a slice too thin for words: there they go, without moving. */
    .lx [data-deck][data-open] .lx-founder:not([data-on]) .lx-founder-text { opacity: 0; transition: opacity 0.2s; }
  }
  @media (prefers-reduced-motion: reduce) {
    .lx [data-deck] .lx-founder, .lx [data-deck] .lx-founder .lx-founder-text { transition: none; }
  }`;

export function teamDeck(page: Window) {
  const doc = page.document;
  let deck: HTMLElement | null = null, people: HTMLElement[] = [];
  let timers: number[] = [], watch: IntersectionObserver | null = null;

  /** The parts of a card's words that move on their own: the city with its country, each word of the name, the role. */
  const parts = new Map<HTMLElement, HTMLElement[]>();
  /** The name as it was, given back when the deck is taken away. */
  const names = new Map<HTMLElement, string>();
  const split = (el: HTMLElement) => {
    const strong = el.querySelector<HTMLElement>(".lx-founder-name strong");
    if (strong && !names.has(strong)) {
      names.set(strong, strong.textContent ?? "");
      strong.replaceChildren(...(strong.textContent ?? "").trim().split(/\s+/).flatMap((w, k) => {
        const s = doc.createElement("span"); s.className = "lx-word"; s.textContent = w;
        return k ? [doc.createTextNode(" "), s] : [s];
      }));
    }
    parts.set(el, [...el.querySelectorAll<HTMLElement>(".lx-founder-text > div, .lx-word, .lx-founder-name > span")]);
  };
  const calm = () => page.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (i: number | null) => {
    if (!deck) return;
    // Where each part is seen now (mid-glide too), then the new state, then each glides from there to its new place.
    const was = people.map(el => (parts.get(el) ?? []).map(p => p.getBoundingClientRect()));
    people.forEach((el, j) => el.toggleAttribute("data-on", j === i));
    deck.toggleAttribute("data-open", i !== null);
    // (off the screen nothing glides: there the words are simply put in place)
    const box = deck.getBoundingClientRect(), seen = box.bottom > 0 && box.top < page.innerHeight;
    people.forEach((el, j) => {
      const list = parts.get(el) ?? [];
      list.forEach(p => p.getAnimations().forEach(a => a.cancel()));
      // (a card still coming in is not seen yet: its words are simply put in place)
      if (!seen || calm() || parseFloat(page.getComputedStyle(el).opacity) < 0.05) return;
      list.forEach((p, k) => {
        const a = was[j][k], b = p.getBoundingClientRect();
        if (!a.height || !b.height) return;
        // (only the name changes size: the rest just moves)
        const dx = a.left - b.left, dy = a.top - b.top, s = p.classList.contains("lx-word") ? a.height / b.height : 1;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.01) return;
        p.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }],
          { duration: 750, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
      });
    });
  };
  const stop = () => { timers.forEach(t => page.clearTimeout(t)); timers = []; };
  /** The one under the mouse, so it can open once the arrival is over. */
  let pointed: number | null = null, at = [NaN, NaN], before = at;
  // Where the mouse is on the screen, over the whole page, so a move can be told from the page scrolling under it.
  const track = (e: PointerEvent) => { before = at; at = [e.screenX, e.screenY]; };
  page.addEventListener("pointermove", track, true);
  const busy = () => !!deck?.hasAttribute("data-intro");
  /** As the arrival begins: Steven alone, open, and the others still to come. */
  const ready = () => {
    stop();
    deck?.setAttribute("data-intro", "");
    people.forEach((el, j) => el.toggleAttribute("data-later", j > 0));
    show(0);
  };
  // Steven, then Frederik comes in and opens, then Veronica, then the three again. Pointing does nothing until then.
  const play = () => {
    ready();
    people.forEach((el, i) => i && timers.push(page.setTimeout(() => { el.removeAttribute("data-later"); show(i); }, i * each)));
    // It ends on the three of them, even under a resting mouse: pointing opens one only once the mouse moves again.
    timers.push(page.setTimeout(() => { deck?.removeAttribute("data-intro"); pointed = null; show(null); }, people.length * each));
  };

  const add = (grid: HTMLElement) => {
    deck = grid;
    people = [...grid.querySelectorAll<HTMLElement>(".lx-founder")];
    grid.setAttribute("data-deck", "");
    people.forEach((el, i) => {
      split(el);
      el.tabIndex = 0;
      // The portrait is now drawn large: let the browser take a larger copy of it.
      const img = el.querySelector("img");
      if (img) img.sizes = "(max-width: 860px) 80vw, 60vw";
      // (a browser sends a move of 0 px when the page scrolls under a resting mouse: that is not pointing)
      el.addEventListener("pointermove", e => {
        const still = before[0] === at[0] && before[1] === at[1];
        if (e.pointerType !== "mouse" || busy() || pointed === i || still) return; pointed = i; show(i); });
      // A tap on a phone opens one, and a tap on the open one gives back the three.
      el.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" && !busy()) show(el.hasAttribute("data-on") ? null : i); });
      el.addEventListener("focus", () => { if (!busy()) show(i); });
    });
    grid.addEventListener("pointerleave", e => { if (e.pointerType !== "mouse") return; pointed = null; if (!busy()) show(null); });
    grid.addEventListener("focusout", e => { if (!grid.contains(e.relatedTarget as Node) && !busy()) show(null); });
    ready();
    // Each time the team comes on the screen; away from it, it is made ready to begin again.
    watch = new (page as Window & typeof globalThis).IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play();
      else ready();
    }, { threshold: 0.6 });
    watch.observe(grid);
  };

  const timer = page.setInterval(() => {
    const grid = doc.querySelector<HTMLElement>(".lx[data-ready] .lx-founders-grid");
    if (grid && grid !== deck) { watch?.disconnect(); add(grid); }
  }, 200);

  return () => {
    page.clearInterval(timer);
    page.removeEventListener("pointermove", track, true);
    stop();
    watch?.disconnect();
    deck?.removeAttribute("data-deck");
    deck?.removeAttribute("data-open");
    deck?.removeAttribute("data-intro");
    people.forEach(el => el.removeAttribute("data-later"));
    names.forEach((name, strong) => { strong.textContent = name; });
  };
}
