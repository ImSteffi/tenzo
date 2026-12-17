"use client";

import { useSyncExternalStore } from "react";

const FINE = "(any-pointer: fine)";
const COARSE = "(pointer: coarse)";
const NARROW = "(max-width: 720px)";

function subscribeNarrow(onStoreChange: () => void) {
  const narrow = window.matchMedia(NARROW);
  narrow.addEventListener("change", onStoreChange);
  return () => narrow.removeEventListener("change", onStoreChange);
}

/** Phone-width layout, including a desktop window resized to a phone. */
export function useNarrowViewport(): boolean {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

/**
 * Touch-primary device (phone / tablet without a mouse).
 *
 * Overlay follows the pointer: WASD+look on a fine pointer, SuperSplat
 * joystick on coarse-only. `any-pointer: fine` wins so a touchscreen
 * laptop still gets desktop chrome.
 *
 * Server snapshot is `true` so SSR never paints WASD onto phones.
 */
function prefersTouch(): boolean {
  if (window.matchMedia(FINE).matches) return false;
  return window.matchMedia(COARSE).matches;
}

function subscribe(onStoreChange: () => void) {
  const fine = window.matchMedia(FINE);
  const coarse = window.matchMedia(COARSE);
  fine.addEventListener("change", onStoreChange);
  coarse.addEventListener("change", onStoreChange);
  return () => {
    fine.removeEventListener("change", onStoreChange);
    coarse.removeEventListener("change", onStoreChange);
  };
}

export function usePrefersTouchControls(): boolean {
  return useSyncExternalStore(subscribe, prefersTouch, () => true);
}

export function stageFillsHeroSlot(): boolean {
  return (
    window.matchMedia(NARROW).matches ||
    !window.matchMedia(FINE).matches
  );
}
