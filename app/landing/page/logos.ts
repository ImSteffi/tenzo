// The pill logo at the foot of the preview, large, with a picker under it: one for the mark and one for the word, each
// going through the logos made in the logo generator (concepts/clay-logo; cut by its cut-for-landing.cjs into
// public/landing/logos). The first choice of each is the page's own. The choice is kept in this browser.

type Logo = { id: number; src: string; ratio: number };
const key = "tenzo-landing-logo";

export const logoStyle = `
  .lx .lx-footer-top .lx-brand, .lx .lx-footer-mark > span:not(.lx-pill) { display: none; }
  .lx .lx-footer-mark { display: flex; justify-content: center; overflow: visible; padding-bottom: 44px; }
  .lx .lx-footer-mark .lx-pill {
    font-size: min(9vw, 12svh); gap: 0.5em; padding: 0.3em 0.9em 0.45em 0.75em; letter-spacing: normal; text-transform: none;
    transform: translateY(calc((1 - var(--p, 1)) * 40%));
  }
  /* (the page moves every span in .lx-footer-mark for the letters' rise: not those in the pill) */
  .lx .lx-pill span { transform: none; }
  .lx .lx-pill .lx-pick { position: relative; align-self: stretch; display: inline-flex; align-items: center; justify-content: center; }
  .lx .lx-pill .lx-pick > img { display: none; width: auto; }
  .lx .lx-pill .lx-pick[data-at] > img { display: block; }
  .lx .lx-pill .lx-pick[data-at] > :not(img, .lx-toggle) { display: none; }
  .lx .lx-pill [data-part="mark"] > img { height: 1.3em; }
  .lx .lx-pill [data-part="word"] > img { height: 0.95em; }
  /* The picker of each part stands under it, just below the pill (each part is as tall as the pill's inside, and the
     toggle is placed in the pill's own size, then drawn small). */
  .lx .lx-pill .lx-toggle { position: absolute; display: flex; left: 50%; top: calc(100% + 0.45em + 10px); transform: translateX(-50%); }
  .lx .lx-toggle-in {
    display: inline-flex; align-items: center; gap: 4px; padding: 3px; border-radius: 999px;
    font: 500 12px/1 system-ui, sans-serif; color: rgba(255, 255, 255, 0.7); white-space: nowrap;
    background: rgba(255, 255, 255, 0.06); box-shadow: inset 0 0 0 1px rgba(176, 252, 56, 0.18);
  }
  .lx .lx-toggle-in b { min-width: 74px; text-align: center; font-weight: 500; font-variant-numeric: tabular-nums; }
  .lx .lx-toggle-in button {
    width: 24px; height: 24px; border: 0; border-radius: 50%; padding: 0; cursor: pointer;
    font: 600 14px/1 system-ui, sans-serif; color: #0d1409; background: #b0fc38;
  }
  .lx .lx-toggle-in button:hover { background: #c8ff72; }
  .lx .lx-toggle-in button:focus-visible { outline: 2px solid #b0fc38; outline-offset: 2px; }
  .lx .lx-toggle-in i { font-style: normal; }
  /* Narrow, the mark is thinner than its picker: the two stand at the pill's two ends instead, without their names. */
  @media (max-width: 600px) {
    .lx .lx-pill .lx-pick { position: static; }
    .lx .lx-pill .lx-toggle { top: calc(100% + 10px); transform: none; }
    .lx .lx-pill [data-part="mark"] .lx-toggle { left: 0; }
    .lx .lx-pill [data-part="word"] .lx-toggle { left: auto; right: 0; }
    .lx .lx-toggle-in i { display: none; }
    .lx .lx-toggle-in b { min-width: 44px; }
  }`;

/** Puts the picker pill in the footer, once React has drawn the page. True if it changed the page. */
export function logoPicker(doc: Document) {
  const mark = doc.querySelector<HTMLElement>(".lx-footer-mark"), pill = doc.querySelector(".lx-footer-top .lx-brand .tenzo-mark");
  if (!mark || !pill || mark.querySelector(".lx-pill")) return false;
  const page = doc.defaultView;
  if (!page) return false;
  // A span, not the link the original is: a button in a link would follow it.
  const box = doc.createElement("span");
  box.className = "tenzo-mark lx-pill";
  const svg = pill.querySelector("svg")?.cloneNode(true), word = pill.querySelector(".tenzo-3d")?.cloneNode(true);
  const saved = (() => { try { return JSON.parse(page.localStorage.getItem(key) ?? "{}") as Record<string, number>; } catch { return {}; } })();
  const lists: Record<string, Logo[]> = { mark: [], word: [] };
  const parts = (["mark", "word"] as const).map(part => {
    const pick = doc.createElement("span");
    pick.className = "lx-pick";
    pick.dataset.part = part;
    const own = part === "mark" ? svg : word;
    if (own) pick.append(own);
    const img = doc.createElement("img");
    img.alt = "";
    const toggle = doc.createElement("span");
    toggle.className = "lx-toggle";
    toggle.innerHTML = `<span class="lx-toggle-in"><button type="button" aria-label="Previous ${part}">‹</button><b></b><button type="button" aria-label="Next ${part}">›</button></span>`;
    pick.append(img, toggle);
    const label = toggle.querySelector("b")!;
    /** 0 is the page's own; 1… the generated ones. */
    let at = 0;
    const set = (i: number, keep = true) => {
      const list = lists[part], n = list.length + 1;
      at = ((i % n) + n) % n;
      const logo = at ? list[at - 1] : null;
      if (logo) { img.src = logo.src; pick.dataset.at = String(logo.id); } else pick.removeAttribute("data-at");
      label.innerHTML = `<i>${part === "mark" ? "Mark" : "Word"} ${logo ? `#${logo.id}` : "own"} · </i>${at + 1}/${n}`;
      if (!keep) return;
      saved[part] = logo?.id ?? 0;
      try { page.localStorage.setItem(key, JSON.stringify(saved)); } catch { /* (private mode: not kept) */ }
    };
    const [back, next] = toggle.querySelectorAll("button");
    back.addEventListener("click", () => set(at - 1));
    next.addEventListener("click", () => set(at + 1));
    toggle.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { set(at - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { set(at + 1); e.preventDefault(); }
    });
    return { part, pick, set };
  });
  box.append(...parts.map(p => p.pick));
  mark.removeAttribute("aria-hidden");
  mark.append(box);
  parts.forEach(p => p.set(0, false));
  page.fetch("/landing/logos/logos.json").then(r => r.json()).then((list: { marks: Logo[]; words: Logo[] }) => {
    lists.mark = list.marks;
    lists.word = list.words;
    // back to the one picked last time
    parts.forEach(p => p.set(Math.max(0, lists[p.part].findIndex(l => l.id === saved[p.part]) + 1)));
  }).catch(() => {});
  return true;
}
