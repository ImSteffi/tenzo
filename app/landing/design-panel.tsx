"use client";
// The design panel beside every /landing page: the titles' settings on top, the font cards below them.
// Up and down step through the fonts, or change a setting once its number has been clicked. Right saves the font as a
// favorite, or takes it back out. Left offers to take it out: of the favorites if it is one, of the list if not.
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Star } from "lucide-react";
import type { Font } from "./fonts";
import { nearest, useDesign } from "./design";
import { fonts } from "./professional";
import { deviceAt, devices, save, start, titleAt, undo, useSaved, type View } from "./saved";

type Setting = "size" | "weight" | "spacing" | "leading";

const ranges = {
  size: { label: "Size", min: 16, max: 160, step: 1 },
  spacing: { label: "Letter gap", min: -10, max: 30, step: 1 },
  leading: { label: "Line height", min: 70, max: 180, step: 5 },
};

export default function DesignPanel({ children }: { children: ReactNode }) {
  const saved = useSaved();
  const { font, weight } = useDesign();
  const { view, values, capitals, shown: pageWidth } = saved;
  // Sizes are set for the device on screen. The cover has no device view; it uses the computer's.
  const device = pageWidth ? deviceAt(pageWidth) : "computer";
  const asked = Math.round(pageWidth ? titleAt(saved.title, pageWidth) : saved.title.computer.px);
  const size = Math.min(asked, saved.most ?? asked);
  const name = font.name;
  const [setting, setSetting] = useState<Setting | null>(null);
  const [asking, setAsking] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  const isFavorite = (f: Font) => saved.favorites.includes(f.name);
  const lists = {
    pro: fonts.filter(f => f.pro && !saved.removed.includes(f.name)),
    all: fonts.filter(f => !saved.removed.includes(f.name)),
    favorites: fonts.filter(isFavorite),
  };
  const shown = lists[view];

  function choose(next: string) {
    save({ font: next });
    setAsking(false);
  }

  function show(next: View) {
    save({ view: next });
    setSetting(null);
    setAsking(false);
    const first = lists[next][0];
    if (first && !lists[next].includes(font)) save({ font: first.name });
    list.current?.scrollTo(0, 0);
  }

  /** Moves on to the next font when the chosen one is about to leave the list on screen. */
  function leave(f: Font) {
    const at = shown.findIndex(other => other.name === f.name);
    const neighbour = shown[at + 1] ?? shown[at - 1];
    if (f.name === font.name && neighbour) save({ font: neighbour.name });
  }

  function toggleFavorite(f: Font) {
    if (isFavorite(f)) {
      save({ favorites: saved.favorites.filter(n => n !== f.name) });
      if (view === "favorites") leave(f);
    } else {
      save({ favorites: [...saved.favorites, f.name], removed: saved.removed.filter(n => n !== f.name) });
    }
    setAsking(false);
  }

  function remove() {
    if (isFavorite(font)) return toggleFavorite(font);
    save({ removed: [...saved.removed, font.name] });
    leave(font);
    setAsking(false);
  }

  function step(up: boolean) {
    if (setting === "weight") {
      const next = font.weights[font.weights.indexOf(weight) + (up ? 1 : -1)];
      if (next) save({ values: { ...values, weight: next } });
    } else if (setting === "size") {
      if (up && saved.most !== null) return; // no larger title fits
      const { min, max } = ranges.size;
      const px = Math.min(max, Math.max(min, size + (up ? 1 : -1)));
      save({ title: { ...saved.title, [device]: { px, at: pageWidth ?? saved.title.computer.at } } });
    } else if (setting) {
      const { min, max, step: by } = ranges[setting];
      save({ values: { ...values, [setting]: Math.min(max, Math.max(min, values[setting] + (up ? by : -by))) } });
    } else if (shown.length) {
      const at = shown.indexOf(font);
      choose(shown[at < 0 ? 0 : (at + (up ? -1 : 1) + shown.length) % shown.length].name);
    }
  }

  // The keys work wherever the focus is.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        return undo();
      }
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      const onAnswer = e.target instanceof Element && e.target.closest(".landing-ask");
      if (e.key === "ArrowUp" || e.key === "ArrowDown") step(e.key === "ArrowUp");
      else if (e.key === "ArrowRight") {
        if (shown.includes(font) && !e.repeat) toggleFavorite(font);
      }
      else if (e.key === "ArrowLeft") {
        if (shown.includes(font)) setAsking(true);
      } else if (e.key === "Enter" && asking && !onAnswer) remove();
      else if (e.key === "Escape") {
        setAsking(false);
        setSetting(null);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The chosen card stays in sight; if the focus was on a card, it moves along.
  useEffect(() => {
    const card = list.current?.querySelector<HTMLElement>(".is-chosen");
    if (list.current?.contains(document.activeElement)) card?.querySelector("button")?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [name, view, asking]);

  const cell = (key: Setting, label: string, value: string | number) => (
    <button key={key} type="button" aria-pressed={setting === key} onClick={() => setSetting(setting === key ? null : key)}>
      <span>{label}</span>
      <b>{value}</b>
    </button>
  );

  return (
    <div className="landing">
      {fonts.map(f => f.css).filter(href => href !== undefined).map(href => <link key={href} rel="stylesheet" href={href} precedence="default" />)}
      <nav className="landing-bar" aria-label="Title font and settings">
        {pageWidth !== null && (
          <div className="landing-views landing-devices">
            {(["phone", "tablet", "computer"] as const).map(d => (
              <button key={d} type="button" aria-pressed={device === d} onClick={() => save({ width: devices[d].width })}>
                {devices[d].label}
              </button>
            ))}
          </div>
        )}
        <div className="landing-settings">
          {cell("size", ranges.size.label, size)}
          {cell("weight", "Thickness", weight)}
          {cell("spacing", ranges.spacing.label, values.spacing)}
          {cell("leading", ranges.leading.label, (values.leading / 100).toFixed(2))}
          <button type="button" aria-pressed={capitals} onClick={() => save({ capitals: !capitals })}>
            <span>Capitals</span>
            <b>{capitals ? "On" : "Off"}</b>
          </button>
          <button type="button" onClick={() => {
            // Sizes go back for the device on screen only.
            save({
              values: start.values,
              capitals: start.capitals,
              title: { ...saved.title, [device]: start.title[device] },
              sizes: { ...saved.sizes, [device]: {} },
            });
            setSetting(null);
          }}>
            <span>Settings</span>
            <b>Reset</b>
          </button>
        </div>

        <div className="landing-views">
          {(["pro", "all", "favorites"] as const).map(v => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => show(v)}>
              {{ pro: "Pro", all: "All", favorites: "Favorites" }[v]} {lists[v].length}
            </button>
          ))}
        </div>

        <div ref={list} className="landing-fonts">
          {shown.map((f, i) => {
            const chosen = f === font;
            return (
              <Fragment key={f.name}>
                {f.group !== shown[i - 1]?.group && <h2>{f.group}</h2>}
                <div className={chosen ? "landing-card is-chosen" : "landing-card"}>
                  <button
                    type="button"
                    className="landing-pick"
                    aria-pressed={chosen}
                    onClick={() => { choose(f.name); setSetting(null); }}
                    style={{ fontFamily: `${f.family}, sans-serif`, fontWeight: nearest(f.weights, 600) }}
                  >
                    {f.name}
                  </button>
                  <button
                    type="button"
                    className="landing-star"
                    aria-label={isFavorite(f) ? `Remove ${f.name} from favorites` : `Save ${f.name} as a favorite`}
                    onClick={() => toggleFavorite(f)}
                  >
                    <Star size={18} fill={isFavorite(f) ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                  {chosen && asking && (
                    <div className="landing-ask" role="group" aria-label={`Remove ${f.name}?`}>
                      <p>{isFavorite(f) ? "Remove from favorites?" : "Remove from the list?"}</p>
                      <button type="button" onClick={remove}>Remove</button>
                      <button type="button" onClick={() => setAsking(false)}>Keep</button>
                    </div>
                  )}
                </div>
              </Fragment>
            );
          })}
          {!shown.length && (
            <p className="landing-empty">
              {view === "favorites" ? "No favorites yet. In Pro or All, press → on a font to save it here." : "Every font has been removed."}
            </p>
          )}
          {view !== "favorites" && saved.removed.length > 0 && (
            <button type="button" className="landing-restore" onClick={() => save({ removed: [] })}>
              Bring back {saved.removed.length} removed
            </button>
          )}
        </div>

        <p className="landing-keys">
          {asking ? "Enter removes · Esc keeps" : setting ? "↑ ↓ change the number · Esc back to fonts" : "↑ ↓ fonts · → favorite · ← remove · Ctrl+Z undo"}
        </p>
      </nav>

      <main className="landing-stage">{children}</main>
    </div>
  );
}
