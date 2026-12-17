"use client";

import { useEffect, useRef } from "react";

const HOT = "a, button, summary, [role=button], label, select, [data-cursor]";
const TEXT = "input, textarea, select, [contenteditable=true]";

/**
 * Lime wedge that trails the pointer, and swells into a solid disc over anything you can use.
 * Only mounted on devices with a fine pointer; the page hides the native cursor while this is live.
 */
export function PointerCursor({ topLayer = false }: { topLayer?: boolean } = {}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<HTMLDivElement>(null);
  const visRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!topLayer || !layer || !window.matchMedia("(pointer: fine)").matches || !layer.showPopover) return;
    const raise = () => {
      if (layer.matches(":popover-open")) layer.hidePopover();
      layer.showPopover();
    };
    raise();
    const watch = new MutationObserver(records => {
      if (records.some(record => record.target instanceof HTMLDialogElement)) raise();
    });
    watch.observe(document.body, {subtree:true, attributes:true, attributeFilter:["open"]});
    return () => {watch.disconnect(); if(layer.matches(":popover-open")) layer.hidePopover();};
  }, [topLayer]);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const pos = posRef.current;
    const vis = visRef.current;
    const clip = clipRef.current;
    if (!pos || !vis || !clip) return;

    const root = document.documentElement;
    root.classList.add("has-pointer-cursor");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let shown = false;
    let raf = 0;
    // "frame" while the pointer is inside the viewer iframe. A parent move
    // wins over a pointer report that was queued on the way out.
    let steer: "parent" | "frame" = "parent";
    let parentMoveAt = 0;

    const sync = () => {
      const blocked =
        document.pointerLockElement != null ||
        root.getAttribute("data-walking") === "true" ||
        root.dataset.stockActive === "true";
      vis.setAttribute("data-visible", !blocked && shown ? "true" : "false");
    };

    let lastTick = 0;
    const tick = (now: number) => {
      // Time-based follow (~40 ms lag) so the cursor keeps up even when a heavy page drops frames.
      const dt = lastTick ? Math.min(100, now - lastTick) : 16.7;
      lastTick = now;
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt / 40);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      pos.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      steer = "parent";
      parentMoveAt = performance.now();
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        sync();
      }
    };

    const modeFor = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      if (!el) return "idle";
      if (el.closest(TEXT)) return "text";
      if (el.closest(HOT)) return "link";
      return "idle";
    };

    const RGB = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)$/;
    // a lime icon on a lime button would vanish - flip to ink when the surface itself is lime
    const isLime = (r: number, g: number, b: number) => g > 140 && g - b > 60 && r < g + 40;
    const surfaceFor = (el: Element) => {
      let node: Element | null = el;
      for (let i = 0; i < 6 && node; i++) {
        const m = RGB.exec(getComputedStyle(node).backgroundColor);
        if (m) {
          const [r, g, bl] = [Number(m[1] ?? 0), Number(m[2] ?? 0), Number(m[3] ?? 0)];
          return isLime(r, g, bl) ? "lime" : "plain";
        }
        node = node.parentElement;
      }
      return "plain";
    };

    const onOver = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      const mode = modeFor(el);
      clip.setAttribute("data-mode", mode);
      clip.setAttribute("data-expanded", mode === "idle" ? "false" : "true");
      clip.setAttribute("data-surface", el ? surfaceFor(el) : "plain");
    };

    const onDown = () => {
      clip.setAttribute("data-press", "true");
    };
    const onUp = () => {
      clip.setAttribute("data-press", "false");
    };
    // Leaving into the viewer iframe has relatedTarget null, same as leaving
    // the window. The iframe is still under the pointer, so keep the cursor.
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget !== null) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      if (hit instanceof HTMLIFrameElement) {
        if (hit.title === "SuperSplat viewer") {
          shown = false;
          sync();
          return;
        }
        steer = "frame";
        return;
      }
      shown = false;
      sync();
    };
    const onLock = () => sync();
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; x?: number; y?: number };
      if (!data || data.type !== "tenzo:pointer") return;
      if (typeof data.x !== "number" || typeof data.y !== "number") return;
      if (steer === "parent" && performance.now() - parentMoveAt < 48) return;
      steer = "frame";
      tx = data.x;
      ty = data.y;
      clip.setAttribute("data-mode", "idle");
      clip.setAttribute("data-expanded", "false");
      if (!shown) {
        shown = true;
        sync();
      }
    };

    const watch = new MutationObserver(() => sync());
    watch.observe(root, {
      attributes: true,
      attributeFilter: ["data-walking", "data-stock-active"],
    });

    window.addEventListener("message", onMessage);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.addEventListener("pointerlockchange", onLock);

    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      root.classList.remove("has-pointer-cursor");
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerlockchange", onLock);
    };
  }, []);

  return (
    <div ref={layerRef} popover={topLayer ? "manual" : undefined} className="pointer-layer" aria-hidden="true">
      <div className="pointer-pos" ref={posRef}>
        <div className="pointer-center">
          <div className="pointer-vis" ref={visRef} data-visible="false">
            <div className="pointer-clip" ref={clipRef} data-expanded="false" data-mode="idle" data-press="false">
              <div className="pointer-glyph">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <path d="M19.1865 31.231L30.9279 23.606L16.1146 15.3034L19.1865 31.231Z" />
                </svg>
              </div>
              <div className="pointer-icon pointer-hex">
                <svg viewBox="0 0 64 64" fill="none" className="h-4 w-4">
                  <path d="M32 5 8 19v26l24 14z" fill="currentColor" />
                  <path d="M37 10.5 54 20.5v23L37 53.5z" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="pointer-icon pointer-caret">
                <svg viewBox="0 0 16 24" fill="none" className="h-5 w-4">
                  <path
                    d="M8 3v18M4 3h8M4 21h8"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

