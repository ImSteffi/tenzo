"use client";

import Lenis from "lenis";

/** Flock Safety homepage: lenis@1.3.23 */
export const WHEEL_MULTIPLIER = 0.9;
/**
 * One-viewport snap. Ease-out cubic: reacts immediately, short settle.
 * Expo-out + 1s+ is what made the old snap crawl at the end.
 */
export const SCROLL_DURATION = 0.7;
export const SCROLL_EASE = (t: number) => {
  const r = 1 - Math.min(1, Math.max(0, t));
  return 1 - r * r * r;
};
const DURATION = SCROLL_DURATION;
const LERP = 0.1;

/** One hero threshold: look, HUD, snap. */
export const HERO_Y = 56;

let lenis: Lenis | null = null;
let consumeWheel: ((dy: number) => boolean) | null = null;

export function getLenis() {
  return lenis;
}

/** Visual scrollY - interpolated position, not the snap target. */
export function getScrollY() {
  const native =
    window.scrollY ||
    document.documentElement.scrollTop ||
    document.body.scrollTop ||
    0;
  if (!lenis) return native;
  const live = lenis as Lenis & {
    animatedScroll?: number;
    actualScroll?: number;
  };
  const animated = live.animatedScroll;
  if (typeof animated !== "number") {
    if (typeof live.actualScroll === "number") return live.actualScroll;
    return native;
  }
  // A Lenis snap tween must win over native touch, or the magnet fights
  // the finger (native at 0, tween at park, then onScroll snaps back).
  if (live.isScrolling === "smooth" || live.isScrolling === true) {
    return animated;
  }
  // Native touch can move the document while Lenis (syncTouch: false) stays put.
  if (Math.abs(native - animated) > 1) return native;
  return animated;
}

export function atHero() {
  return getScrollY() <= HERO_Y;
}

/** Hero magnet snap. Return true to swallow the wheel tick. */
export function setWheelSnap(handler: ((dy: number) => boolean) | null) {
  consumeWheel = handler;
}

export function scrollPageTo(top: number, immediate = false) {
  const y = Math.max(0, top);
  if (lenis && !lenis.isStopped) {
    lenis.scrollTo(y, {
      immediate,
      duration: immediate ? undefined : DURATION,
      easing: immediate ? undefined : SCROLL_EASE,
      lock: !immediate,
      force: true,
    });
    return;
  }
  window.scrollTo(0, y);
}

/** Feed iframe wheel into Lenis the same way a native wheel tick does. */
export function applyPageWheel(dx: number, dy: number) {
  if (consumeWheel?.(dy)) return true;
  if (!lenis || lenis.isStopped) return false;
  if (!dx && !dy) return false;
  const delta = lenis.isHorizontal ? dx : dy;
  lenis.scrollTo(lenis.targetScroll + delta * WHEEL_MULTIPLIER, {
    programmatic: false,
    duration: DURATION,
    lerp: LERP,
  });
  return true;
}

export function attachPageScroll() {
  if (lenis) return lenis;
  const instance = new Lenis({
    autoRaf: true,
    duration: DURATION,
    lerp: LERP,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: WHEEL_MULTIPLIER,
    touchMultiplier: 1.1,
    orientation: "vertical",
    gestureOrientation: "vertical",
  });
  lenis = instance;
  return instance;
}

export function detachPageScroll() {
  if (!lenis) return;
  lenis.destroy();
  lenis = null;
}

export function pausePageScroll() {
  lenis?.stop();
}

export function resumePageScroll() {
  lenis?.start();
}
