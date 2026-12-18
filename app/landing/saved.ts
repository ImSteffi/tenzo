// Everything set on the design panel. Kept in this browser, so it is the same on every /landing page and after a refresh.
import { useSyncExternalStore } from "react";

export type View = "pro" | "all" | "favorites";

/** Phone, tablet and computer each keep their own sizes. width is what the device button shows. */
export const devices = {
  phone: { label: "Phone", from: 0, width: 390 },
  tablet: { label: "Tablet", from: 600, width: 768 },
  computer: { label: "Computer", from: 1024, width: null },
};
export type Device = keyof typeof devices;
export const deviceAt = (width: number): Device =>
  width < devices.tablet.from ? "phone" : width < devices.computer.from ? "tablet" : "computer";

/** Whole numbers, so stepping stays exact: spacing is in hundredths of the letter size, leading in percent. */
export const start = {
  values: { weight: 400, spacing: -3, leading: 110 },
  capitals: false,
  /** The main title's size in pixels, and the page width it was set at. On that device's other widths it follows the width. */
  title: { phone: { px: 44, at: 390 }, tablet: { px: 64, at: 768 }, computer: { px: 96, at: 1440 } },
  /** Sizes of single elements on /landing/page, in percent, by CSS path. */
  sizes: { phone: {}, tablet: {}, computer: {} } as Record<Device, Record<string, number>>,
};

/** The main title's size at a page width, in pixels. */
export function titleAt(title: typeof start.title, width: number) {
  const { px, at } = title[deviceAt(width)];
  return (px * width) / at;
}

/** width is how wide the page is asked to be on /landing/page, in pixels; null fills the room there is. shown is how wide
    it is right now; null while no page is shown. most is the largest main title that fits there, once that is reached. */
export type Saved = typeof start & { width: number | null; shown: number | null; most: number | null; font: string; view: View; favorites: string[]; removed: string[] };

const key = "tenzo-landing-fonts";
const empty: Saved = { ...start, width: null, shown: null, most: null, font: "Libre Caslon Display", view: "pro", favorites: [], removed: [] };
const listeners = new Set<() => void>();
let current: Saved | null = null;
/** The favorites and removed fonts before each change, for undo. */
const history: Pick<Saved, "favorites" | "removed">[] = [];

// Six favorites taken out by mistake on 14 Dec 2026, put back once per browser. Can be deleted after that.
const lost = ["Bricolage Grotesque", "Schibsted Grotesk", "Darker Grotesque", "Albert Sans", "Work Sans", "Wix Madefor Display"];
function putBack(saved: Saved): Saved {
  if (!saved.favorites.length || localStorage.getItem(`${key}-put-back`)) return saved;
  const next = { ...saved, favorites: [...new Set([...saved.favorites, ...lost])], removed: saved.removed.filter(n => !lost.includes(n)) };
  localStorage.setItem(key, JSON.stringify(next));
  localStorage.setItem(`${key}-put-back`, "1");
  return next;
}

/** Before 14 Dec 2026 there was one set of sizes for every width. It was set on a computer, so it stays there. */
function perDevice(stored: Record<string, unknown>) {
  if (!stored.values || stored.title) return stored;
  const { size, ...values } = stored.values as Record<string, number>;
  return {
    ...stored,
    values,
    title: { ...start.title, computer: { px: size ?? 45, at: 1600 } },
    sizes: { ...start.sizes, computer: stored.sizes ?? {} },
  };
}

function read(): Saved {
  if (!current) {
    try {
      current = putBack({ ...empty, ...perDevice(JSON.parse(localStorage.getItem(key) ?? "{}")), shown: null, most: null });
    } catch {
      current = empty;
    }
  }
  return current as Saved;
}

export function save(changes: Partial<Saved>) {
  const { favorites, removed } = read();
  if (changes.favorites || changes.removed) history.push({ favorites, removed });
  const next = { ...read(), ...changes };
  current = next;
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Storage is off or full: it still works until the page is closed.
  }
  listeners.forEach(listener => listener());
}

/** Takes back the last change to the favorites or the removed fonts. */
export function undo() {
  const before = history.pop();
  if (!before) return;
  save(before);
  history.pop(); // the undo itself
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useSaved = () => useSyncExternalStore(subscribe, read, () => empty);
