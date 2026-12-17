"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { useLocale } from "@/components/LocaleProvider";
import { applyPageWheel, atHero, getLenis } from "@/lib/pageScroll";
import { useNarrowViewport, usePrefersTouchControls } from "@/lib/prefersTouchControls";

import styles from "./index.module.scss";
import Tip from "@/components/Tip";

export type Splat = {
  id: string;
  src: string;
  titleKey: string;
};

const MOVE_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ShiftLeft",
  "ShiftRight",
]);

/** Arrow keys move like WASD (engine only binds WASD). */
const ARROW_TO_MOVE: Record<string, string> = {
  ArrowUp: "KeyW",
  ArrowDown: "KeyS",
  ArrowLeft: "KeyA",
  ArrowRight: "KeyD",
};

const VIEWER_CODES = new Set([
  ...MOVE_CODES,
  ...Object.keys(ARROW_TO_MOVE),
  "Space",
]);

function moveCodeFor(code: string) {
  return ARROW_TO_MOVE[code] ?? code;
}

function keyForMoveCode(code: string) {
  if (code === "ShiftLeft" || code === "ShiftRight") return "Shift";
  return code.slice(3).toLowerCase();
}

function releaseMoveKeys(win: Window | null) {
  if (!win) return;
  for (const code of MOVE_CODES) {
    try {
      win.dispatchEvent(
        new KeyboardEvent("keyup", {
          key: keyForMoveCode(code),
          code,
          bubbles: true,
          cancelable: true,
        }),
      );
    } catch {}
  }
}

type FullscreenHostDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

type FullscreenHostElement = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};

function activeFullscreenElement(): Element | null {
  const doc = document as FullscreenHostDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function landscapePhone() {
  return window.matchMedia("(orientation: landscape) and (pointer: coarse)")
    .matches;
}

/**
 * Chrome Android finishes immersive fullscreen only after the content view
 * grows past the landscape address bar and tab strip. Those stay if the
 * document cannot scroll. screen.width/height do not always swap on rotate,
 * so the short side is the full landscape display.
 */
function stretchForLandscapeFullscreen(): () => void {
  const root = document.documentElement;
  const body = document.body;
  const saved = {
    rootHeight: root.style.height,
    rootMin: root.style.minHeight,
    bodyHeight: body.style.height,
    bodyMin: body.style.minHeight,
  };
  const full = Math.min(window.screen.width, window.screen.height);
  const h = `${Math.ceil(full + 1)}px`;
  root.style.height = h;
  root.style.minHeight = h;
  body.style.height = h;
  body.style.minHeight = h;
  if (window.scrollY < 1) window.scrollTo(0, 1);
  return () => {
    root.style.height = saved.rootHeight;
    root.style.minHeight = saved.rootMin;
    body.style.height = saved.bodyHeight;
    body.style.minHeight = saved.bodyMin;
  };
}

/** Fullscreen the viewer cell, not the page. Null when the API is missing. */
function requestViewerFullscreen(cell: HTMLElement): Promise<void> | null {
  const host = cell as FullscreenHostElement;
  if (typeof host.requestFullscreen === "function") {
    const options = { navigationUI: "hide" };
    return host.requestFullscreen(options as FullscreenOptions);
  }
  if (typeof host.webkitRequestFullscreen === "function") {
    host.webkitRequestFullscreen();
    return Promise.resolve();
  }
  return null;
}

function viewerInBrowserFullscreen(cell: HTMLElement | null): boolean {
  const el = activeFullscreenElement();
  if (!el) return false;
  return (
    el === document.documentElement ||
    el === document.body ||
    el === cell
  );
}

function exitDocumentFullscreen(): Promise<void> | null {
  if (!activeFullscreenElement()) return null;
  if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
    return document.exitFullscreen();
  }
  const doc = document as FullscreenHostDocument;
  if (typeof doc.webkitExitFullscreen === "function") {
    doc.webkitExitFullscreen();
    return Promise.resolve();
  }
  return null;
}

function requestLookLock(el: HTMLElement | null) {
  if (!el?.isConnected) return;
  if (el.ownerDocument !== document) return;
  if (document.pointerLockElement === el) return;

  // Plain lock. unadjustedMovement sticks and then snaps back on a
  // laptop trackpad; a mouse does not need it either.
  try {
    const result = el.requestPointerLock();
    if (result && typeof result.catch === "function") {
      void result.catch(() => {});
    }
  } catch {}
}

function TouchMoveStick({
  label,
  onMove,
  onHeld,
  measureLabel,
  measureTip,
  clearLabel,
  hasMeasurements,
  measuring,
  onMeasure,
}: {
  label: string;
  measureTip?: string;
  onMove: (x: number, y: number) => void;
  onHeld?: (held: boolean) => void;
  measureLabel?: string;
  clearLabel?: string;
  hasMeasurements?: boolean;
  measuring?: boolean;
  onMeasure?: () => void;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const pointerRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  const onHeldRef = useRef(onHeld);
  onMoveRef.current = onMove;
  onHeldRef.current = onHeld;

  const apply = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    const knob = knobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const knobSize = knob.getBoundingClientRect().width;
    const max = Math.max(8, rect.width / 2 - knobSize / 2 - 3);
    let dx = clientX - (rect.left + rect.width / 2);
    let dy = clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onMoveRef.current(dx / max, dy / max);
  };

  const end = () => {
    pointerRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = "";
    onHeldRef.current?.(false);
    onMoveRef.current(0, 0);
  };

  return (
    <div className={styles.moveCluster}>
      {onMeasure ? (
        // touch screens have no hover: the tip opens by itself the first time, after the walking hint has gone
        <Tip text={measureTip ?? measureLabel ?? ""} once="shap3d-tip-measure" delay={6500}>
        <button
          type="button"
          className={measuring ? `${styles.moveMeasure} ${styles.moveMeasureOn}` : styles.moveMeasure}
          aria-pressed={measuring}
          aria-label={hasMeasurements ? clearLabel : measureLabel}
          data-no-snap=""
          data-splat-ui=""
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onMeasure();
          }}
        >
          {hasMeasurements ? "C" : "M"}
        </button>
        </Tip>
      ) : null}
      <div
        ref={baseRef}
        className={styles.moveStick}
        role="group"
        aria-label={label}
        data-no-snap=""
        onPointerDown={(event) => {
        if (event.button !== 0) return;
        if (pointerRef.current != null) return;
        pointerRef.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {}
        if (event.cancelable) event.preventDefault();
        onHeldRef.current?.(true);
        apply(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (pointerRef.current !== event.pointerId) return;
        apply(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        if (pointerRef.current !== event.pointerId) return;
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {}
        end();
      }}
      onPointerCancel={end}
    >
      <span ref={knobRef} className={styles.moveKnob} />
      </div>
      <span className={styles.moveHint} aria-hidden="true">MOVE</span>
    </div>
  );
}

function TouchLookSurface({
  enabled,
  joyHeldRef,
  frameRef,
  onLook,
  onTap,
  onZoom,
}: {
  enabled: boolean;
  joyHeldRef: { current: boolean };
  frameRef: { current: HTMLIFrameElement | null };
  onLook: (
    phase: "start" | "move" | "end",
    id: number,
    x: number,
    y: number,
  ) => void;
  onTap?: (x: number, y: number) => void;
  onZoom?: (delta: number) => void;
}) {
  const pointerRef = useRef<number | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const modeRef = useRef<"pending" | "look">("pending");
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef(0);
  const pinchAccRef = useRef(0);
  const pinchedRef = useRef(false);
  const onLookRef = useRef(onLook);
  const onTapRef = useRef(onTap);
  const onZoomRef = useRef(onZoom);
  onLookRef.current = onLook;
  onTapRef.current = onTap;
  onZoomRef.current = onZoom;

  useEffect(() => {
    if (enabled) return;
    const id = pointerRef.current;
    if (id != null && modeRef.current === "look") {
      onLookRef.current("end", id, 0, 0);
    }
    pointerRef.current = null;
    pointersRef.current.clear();
    pinchRef.current = 0;
    pinchAccRef.current = 0;
    pinchedRef.current = false;
    modeRef.current = "pending";
  }, [enabled]);

  const toFrame = (clientX: number, clientY: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const pinchSpan = () => {
    const pts = [...pointersRef.current.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const endLook = (id: number, clientX: number, clientY: number) => {
    if (modeRef.current === "look" && pointerRef.current === id) {
      const pt = toFrame(clientX, clientY);
      onLookRef.current("end", id, pt.x, pt.y);
    }
    if (pointerRef.current === id) {
      pointerRef.current = null;
      modeRef.current = "pending";
    }
  };

  if (!enabled) return null;

  return (
    <div
      className={styles.touchLook}
      data-no-snap=""
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        pointersRef.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {}
        if (event.cancelable) event.preventDefault();
        if (pointersRef.current.size >= 2) {
          if (pointerRef.current != null) {
            endLook(pointerRef.current, event.clientX, event.clientY);
          }
          pinchedRef.current = true;
          pinchAccRef.current = 0;
          pinchRef.current = pinchSpan();
          return;
        }
        if (pointerRef.current != null) return;
        pointerRef.current = event.pointerId;
        originRef.current = { x: event.clientX, y: event.clientY };
        modeRef.current = joyHeldRef.current ? "look" : "pending";
        if (modeRef.current === "look") {
          const pt = toFrame(event.clientX, event.clientY);
          onLookRef.current("start", event.pointerId, pt.x, pt.y);
        }
      }}
      onPointerMove={(event) => {
        if (!pointersRef.current.has(event.pointerId)) return;
        pointersRef.current.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });
        if (pointersRef.current.size >= 2) {
          const span = pinchSpan();
          const prev = pinchRef.current;
          pinchRef.current = span;
          if (prev > 0 && span > 0) {
            pinchAccRef.current += span - prev;
            if (pinchAccRef.current >= 56) {
              pinchAccRef.current = 0;
              onZoomRef.current?.(1);
            } else if (pinchAccRef.current <= -56) {
              pinchAccRef.current = 0;
              onZoomRef.current?.(-1);
            }
          }
          return;
        }
        if (pointerRef.current !== event.pointerId) return;
        const origin = originRef.current;
        const dist = Math.hypot(
          event.clientX - origin.x,
          event.clientY - origin.y,
        );

        if (modeRef.current === "pending") {
          if (dist < 20) return;
          modeRef.current = "look";
          const start = toFrame(origin.x, origin.y);
          onLookRef.current("start", event.pointerId, start.x, start.y);
        }

        const pt = toFrame(event.clientX, event.clientY);
        onLookRef.current("move", event.pointerId, pt.x, pt.y);
      }}
      onPointerUp={(event) => {
        pointersRef.current.delete(event.pointerId);
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {}
        if (pointersRef.current.size < 2) {
          pinchRef.current = 0;
          pinchAccRef.current = 0;
        }
        if (pinchedRef.current) {
          if (pointerRef.current === event.pointerId) endLook(event.pointerId, event.clientX, event.clientY);
          if (pointersRef.current.size === 0) pinchedRef.current = false;
          return;
        }
        if (pointerRef.current !== event.pointerId) return;
        const tapped = modeRef.current === "pending";
        const origin = originRef.current;
        endLook(event.pointerId, event.clientX, event.clientY);
        if (!tapped || !onTapRef.current) return;
        const dist = Math.hypot(
          event.clientX - origin.x,
          event.clientY - origin.y,
        );
        if (dist >= 20) return;
        const pt = toFrame(origin.x, origin.y);
        onTapRef.current(pt.x, pt.y);
      }}
      onPointerCancel={(event) => {
        pointersRef.current.delete(event.pointerId);
        if (pointersRef.current.size < 2) {
          pinchRef.current = 0;
          pinchAccRef.current = 0;
        }
        if (pointersRef.current.size === 0) pinchedRef.current = false;
        endLook(event.pointerId, event.clientX, event.clientY);
      }}
    />
  );
}

export type SplatStageHandle = {
  captureFrame: () => Promise<string>;
  savePose: (key: string) => void;
  restorePose: (key: string) => void;
  resetPose: () => void;
  /** Post a raw message into the viewer iframe. */
  send: (data: Record<string, unknown>) => void;
  /** Same as pressing M with `chainMeasure`. */
  toggleMeasure: () => void;
  /** Same as Esc with `escPauses`: cursor back, look and walk wait for a click. */
  pauseLook: () => void;
  resumeLook: () => void;
};

type SplatStageProps = {
  splat: Splat;
  onReadyChange?: (ready: boolean) => void;
  onProgressChange?: (progress: number) => void;
  /** Splat file missing or the viewer boot threw. */
  onLoadFailed?: () => void;
  /** Look/move is live (page at top, or fullscreen). */
  onActiveChange?: (active: boolean) => void;
  /** Fired while the user is looking/moving - parent can hide chrome. */
  onUserActivity?: () => void;
  /** Past click-to-start - look + WASD while at hero. */
  canLook?: boolean;
  /**
   * True while the cell is in browser fullscreen, or the CSS fallback
   * (`position: fixed`) when the Fullscreen API is missing. Parents with
   * `overflow: hidden` clip that fallback on iOS/WebKit.
   */
  onFullscreenChange?: (full: boolean) => void;
  fill?: boolean;
  /** When set, look/WASD follow this instead of the hero snap. */
  inView?: boolean;
  /** Measure: two-point distance is on. Clicks place A then B. */
  tool?: "look" | "measure";
  /** M toggles measure while the viewer is live. */
  onMeasureToggle?: () => void;
  /** M toggles annotation placement instead of measure. */
  onAnnotateToggle?: () => void;
  /** Distance tool. Off keeps M for notes only and hides the measure hint. */
  allowMeasure?: boolean;
  /** F and the fullscreen button. */
  allowFullscreen?: boolean;
  /** A click can open an annotation. Placement still works. */
  openNotes?: boolean;
  /** White center dot while looking, and the place-mode crosshair. */
  crosshair?: boolean;
  /** Esc releases the cursor and pauses look + WASD until the view is clicked. */
  escPauses?: boolean;
  /** While paused, Esc resumes walk. A click on the room does not. */
  escToggle?: boolean;
  /**
   * While paused, called before Esc resumes walk.
   * Return true to keep the cursor and cancel the current action instead.
   */
  onEscape?: () => boolean;
  /** While paused, a later Esc resumes walk the same way a click does. */
  escResumes?: boolean;
  /**
   * Esc while this returns true stands up into walk instead of pausing.
   * Pointer lock still drops; the cursor stays visible until the next click.
   */
  escStands?: () => boolean;
  onLookPausedChange?: (paused: boolean) => void;
  /** M starts a polyline measure. Each click adds a point. M again clears it. */
  chainMeasure?: boolean;
  onChainMeasureChange?: (on: boolean) => void;
  /** GLB shown as a transparent cursor prop while look is paused. */
  placeUrl?: string | null;
  /** Authoring: place one annotation on the next splat click. */
  placeNote?: boolean;
  onPlaceNoteChange?: (active: boolean) => void;
  onAnnotateOpen?: (
    spec: { id: string; text: string; image?: string } | null,
  ) => void;
  annotateDraft?: { id: string; text: string; image?: string } | null;
  /**
   * The page draws its own note UI. Look and walk stay off while it is up,
   * and a click on the room goes to the pins instead of closing it.
   */
  noteOpen?: boolean;
  /** Look only: no WASD, joystick or tap-jump. */
  lockMove?: boolean;
  /**
   * A move key while `lockMove` is on. Return true to release the lock and
   * start that step. The iframe applies the key after the seat unlocks.
   */
  onLockedMove?: (code: string) => boolean;
  /** Gentle blur on the splat while look is paused. */
  pauseBlur?: boolean;
  annotateRemoveId?: string | null;
  onAnnotateRemoved?: () => void;
  /** Phone remembered performance choice, so the next load boots there. */
  onPerfRemember?: (on: boolean) => void;
  /** Phone applies performance by reloading the viewer once, not live. */
  onPerfLock?: (on: boolean) => void;
  /** Viewer veil - click-to-start sits on the same overlay as a note. */
  overlayStart?: ReactNode;
  /**
   * Replaces the F / Esc chip inside the cell, so it stays visible in
   * browser fullscreen. The page's own hint stays outside the cell.
   */
  corner?: ReactNode;
  /** Keep the cover up after the splat is ready (hero widen). */
  coverHold?: boolean;
  /** Drop the cover before the first frame so a still can show through. */
  unveil?: boolean;
  /** Nothing to show: calm line and reload, instead of a stuck percent. */
  loadError?: boolean;
  /** White cover and ink loader. Homepage open sits on a white page. */
  coverTone?: "dark" | "light";
  /** Keep the loader, but let a poster behind the cover show through. */
  coverClear?: boolean;
  /**
   * Paint this cell over another panel without reparenting the iframe.
   * Moving the iframe in the DOM reloads SuperSplat.
   */
  dockTo?: HTMLElement | null;
  /** `thymos-planner`, `thymos-camera` and `thymos-seat-edit` messages from the viewer iframe. */
  onFrameMessage?: (data: Record<string, unknown>) => void;
};

const SplatStage = forwardRef<SplatStageHandle, SplatStageProps>(
  function SplatStage(
    {
      splat,
      onReadyChange,
      onProgressChange,
      onLoadFailed,
      onActiveChange,
      onUserActivity,
      onFullscreenChange,
      canLook = true,
      fill = false,
      inView,
      tool = "look",
      onMeasureToggle,
      onAnnotateToggle,
      allowMeasure = true,
      allowFullscreen = true,
      openNotes = true,
      crosshair = true,
      placeNote = false,
      onPlaceNoteChange,
      onAnnotateOpen,
      annotateDraft = null,
      noteOpen = false,
      lockMove = false,
      onLockedMove,
      pauseBlur = false,
      annotateRemoveId = null,
      onAnnotateRemoved,
      onPerfRemember,
      onPerfLock,
      overlayStart = null,
      corner = null,
      coverHold = false,
      unveil = false,
      loadError = false,
      coverTone = "dark",
      coverClear = false,
      dockTo = null,
      escPauses = false,
      escToggle = false,
      onEscape,
      escResumes = false,
      escStands,
      onLookPausedChange,
      placeUrl = null,
      chainMeasure = false,
      onChainMeasureChange,
      onFrameMessage,
    },
    ref,
  ) {
  const { t } = useLocale();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const onReadyChangeRef = useRef(onReadyChange);
  const onProgressChangeRef = useRef(onProgressChange);
  const onLoadFailedRef = useRef(onLoadFailed);
  const onActiveChangeRef = useRef(onActiveChange);
  const onUserActivityRef = useRef(onUserActivity);
  const onFullscreenChangeRef = useRef(onFullscreenChange);
  const onPlaceNoteChangeRef = useRef(onPlaceNoteChange);
  const onAnnotateOpenRef = useRef(onAnnotateOpen);
  const onAnnotateRemovedRef = useRef(onAnnotateRemoved);
  const onPerfRememberRef = useRef(onPerfRemember);
  const onMeasureToggleRef = useRef(onMeasureToggle);
  const onAnnotateToggleRef = useRef(onAnnotateToggle);
  const allowMeasureRef = useRef(allowMeasure);
  const allowFullscreenRef = useRef(allowFullscreen);
  const openNotesRef = useRef(openNotes);
  const escPausesRef = useRef(escPauses);
  const escToggleRef = useRef(escToggle);
  const onEscapeRef = useRef(onEscape);
  const escResumesRef = useRef(escResumes);
  const escStandsRef = useRef(escStands);
  /** Esc stood up from a seat. The unlock that follows must not pause. */
  const stoodAtRef = useRef(0);
  const cursorFreeRef = useRef(false);
  /** When this pause started. The Esc that released pointer lock must not also resume. */
  const pausedAtRef = useRef(0);
  const onLookPausedChangeRef = useRef(onLookPausedChange);
  const placeUrlRef = useRef(placeUrl);
  const chainMeasureRef = useRef(chainMeasure);
  const onChainMeasureChangeRef = useRef(onChainMeasureChange);
  const measuringRef = useRef(false);
  const measureHeldPauseRef = useRef(false);
  const propPointRef = useRef({ x: 0, y: 0 });
  const nudgeHoldRef = useRef({ code: "", t0: 0 });
  const lookPausedRef = useRef(false);
  const onFrameMessageRef = useRef(onFrameMessage);
  const pauseLookRef = useRef<() => void>(() => {});
  const resumeLookRef = useRef<() => void>(() => {});
  const toggleMeasureRef = useRef<() => void>(() => {});
  onFrameMessageRef.current = onFrameMessage;
  onReadyChangeRef.current = onReadyChange;
  onProgressChangeRef.current = onProgressChange;
  onLoadFailedRef.current = onLoadFailed;
  onActiveChangeRef.current = onActiveChange;
  onUserActivityRef.current = onUserActivity;
  onFullscreenChangeRef.current = onFullscreenChange;
  onPlaceNoteChangeRef.current = onPlaceNoteChange;
  onAnnotateOpenRef.current = onAnnotateOpen;
  onAnnotateRemovedRef.current = onAnnotateRemoved;
  onPerfRememberRef.current = onPerfRemember;
  onMeasureToggleRef.current = onMeasureToggle;
  onAnnotateToggleRef.current = onAnnotateToggle;
  allowMeasureRef.current = allowMeasure;
  allowFullscreenRef.current = allowFullscreen;
  openNotesRef.current = openNotes;
  escPausesRef.current = escPauses;
  escToggleRef.current = escToggle;
  onEscapeRef.current = onEscape;
  escResumesRef.current = escResumes;
  escStandsRef.current = escStands;
  onLookPausedChangeRef.current = onLookPausedChange;
  placeUrlRef.current = placeUrl;
  chainMeasureRef.current = chainMeasure;
  onChainMeasureChangeRef.current = onChainMeasureChange;

  const isTouch = usePrefersTouchControls();
  const isNarrow = useNarrowViewport();
  const showMoveStick = isTouch || isNarrow;
  const isTouchRef = useRef(isTouch);
  isTouchRef.current = isTouch;
  const [hasMeasurements, setHasMeasurements] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [perfOn, setPerfOn] = useState(false);
  const [perfShown, setPerfShown] = useState(false);
  // Once per visitor, when the scene is first ready to walk: how to move, until the first touch or for six seconds.
  const [walkHint, setWalkHint] = useState(false);
  const perfAuto = splat.src.includes("perf=auto");
  const [isActive, setIsActive] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const isActiveRef = useRef(false);
  const isFullRef = useRef(false);
  const isReadyRef = useRef(false);
  const canLookRef = useRef(canLook);
  const inViewRef = useRef(inView);
  const toolRef = useRef(tool);
  const captureRef = useRef<HTMLDivElement | null>(null);
  const cellRef = useRef<HTMLDivElement>(null);
  const [lockHost, setLockHost] = useState<HTMLDivElement | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lookPaused, setLookPaused] = useState(false);
  const [cursorFree, setCursorFree] = useState(false);
  const [annotateEdit, setAnnotateEdit] = useState(false);
  const annotateEditRef = useRef(false);
  const noteOpenRef = useRef(false);
  const placeNoteRef = useRef(false);
  const lockTimerRef = useRef(0);
  const ignoreUnlockUntilRef = useRef(0);
  const enterFullscreenRef = useRef<() => void>(() => {});
  const exitFullscreenRef = useRef<() => void>(() => {});
  const landscapeStretchRef = useRef<(() => void) | null>(null);
  const joyHeldRef = useRef(false);
  const captureWaitRef = useRef<((url: string) => void) | null>(null);
  const poseWaitRef = useRef<(() => void) | null>(null);
  const skipDockFadeRef = useRef(true);
  const [dockHandoff, setDockHandoff] = useState(false);
  isFullRef.current = isFull;
  isReadyRef.current = isReady;
  canLookRef.current = canLook;
  inViewRef.current = inView;
  toolRef.current = tool;
  annotateEditRef.current = annotateEdit;
  noteOpenRef.current = !!annotateDraft || noteOpen;
  const pageNoteRef = useRef(false);
  pageNoteRef.current = noteOpen && !annotateDraft;
  const lockMoveRef = useRef(false);
  lockMoveRef.current = lockMove;
  const onLockedMoveRef = useRef(onLockedMove);
  onLockedMoveRef.current = onLockedMove;
  /** Move key that stood the viewer up. Its keyup waits until the seat unlocks. */
  const standMoveRef = useRef<string | null>(null);
  placeNoteRef.current = placeNote;
  const veilOn = !!overlayStart || !!annotateDraft;
  useEffect(() => {
    if (!isReady || veilOn) return;
    try { if (localStorage.getItem("shap3d-hint-walk")) return; localStorage.setItem("shap3d-hint-walk", "1"); } catch { return; }
    setWalkHint(true);
    const off = () => setWalkHint(false), timer = setTimeout(off, 6000);
    addEventListener("pointerdown", off, { once: true });
    return () => { clearTimeout(timer); removeEventListener("pointerdown", off); };
  }, [isReady, veilOn]);

  useEffect(() => {
    setIsReady(false);
    setLoadProgress(0);
    setPerfOn(false);
    setPerfShown(false);
    setIsActive(false);
    setIsFull(false);
    setAnnotateEdit(false);
    isActiveRef.current = false;
    onActiveChangeRef.current?.(false);
    onFullscreenChangeRef.current?.(false);
    if (viewerInBrowserFullscreen(cellRef.current)) {
      void exitDocumentFullscreen()?.catch(() => {});
    }
  }, [splat.src]);

  useEffect(() => {
    onReadyChangeRef.current?.(isReady);
  }, [isReady]);

  useEffect(() => {
    onFullscreenChangeRef.current?.(isFull);
  }, [isFull]);

  useEffect(() => {
    const sync = () => {
      const full = viewerInBrowserFullscreen(cellRef.current);
      setIsFull(full);
      if (!full) {
        landscapeStretchRef.current?.();
        landscapeStretchRef.current = null;
        return;
      }
      ignoreUnlockUntilRef.current = performance.now() + 800;
      if (!isTouchRef.current && isActiveRef.current && !noteOpenRef.current) {
        requestLookLock(captureRef.current);
      }
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      if (viewerInBrowserFullscreen(cellRef.current)) {
        void exitDocumentFullscreen()?.catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      onReadyChangeRef.current?.(false);
      onFullscreenChangeRef.current?.(false);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let shown = 0;
    let target = 0;
    let finish = false;
    let fileInAt = 0;
    let painted = -1;

    const paint = (value: number) => {
      const n = Math.max(0, Math.min(100, value));
      const rounded = Math.round(n);
      if (rounded === painted) return;
      painted = rounded;
      setLoadProgress(rounded);
      onProgressChangeRef.current?.(rounded);
    };

    const raise = (n: number) => {
      if (!Number.isFinite(n)) return;
      const clamped = Math.min(100, Math.max(0, n));
      if (clamped >= 100) finish = true;
      if (clamped > target) target = clamped;
      if (target >= 25 && !fileInAt) fileInAt = performance.now();
    };

    const tick = (now: number) => {
      if (cancelled) return;
      let goal = target;
      if (!finish && fileInAt && target < 96) {
        const elapsed = (now - fileInAt) / 1000;
        const crept = 25 + (96 - 25) * (1 - Math.exp(-elapsed / 2.4));
        if (crept > goal) goal = crept;
      }
      if (finish) goal = 100;
      shown += (goal - shown) * (finish ? 0.18 : 0.1);
      if (goal - shown < 0.04) shown = goal;
      paint(shown);
      if (finish && shown >= 99.5) {
        paint(100);
        setIsReady(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === "thymos-measure-state") {
        setHasMeasurements(!!event.data.hasMeasurements);
        return;
      }
      if (
        event.data?.type === "thymos-planner" ||
        event.data?.type === "thymos-camera" ||
        event.data?.type === "thymos-seat-edit"
      ) {
        onFrameMessageRef.current?.(event.data);
        return;
      }
      if (event.data?.type === "thymos-perf") {
        const on = !!event.data.on;
        setPerfOn(on);
        if (on || event.data.pinned) setPerfShown(true);
        if (event.data.remember) onPerfRememberRef.current?.(on);
        return;
      }
      if (event.data?.type === "thymos-progress") {
        raise(Number(event.data.progress));
        return;
      }
      if (event.data?.type === "thymos-ready") {
        onProgressChangeRef.current?.(100);
        if (toolRef.current === "measure") setIsReady(true);
        const url = lookPausedRef.current ? placeUrlRef.current : null;
        frameRef.current?.contentWindow?.postMessage(
          url
            ? { type: "thymos-prop", op: "arm", url }
            : { type: "thymos-prop", op: "clear" },
          window.location.origin,
        );
        return;
      }
      if (event.data?.type === "thymos-snapshot") {
        const url =
          typeof event.data.url === "string" ? event.data.url : "";
        const pending = captureWaitRef.current;
        captureWaitRef.current = null;
        pending?.(url);
        return;
      }
      if (event.data?.type === "thymos-pose" && event.data.done) {
        poseWaitRef.current?.();
        return;
      }
      if (event.data?.type === "thymos-annotate-edit") {
        setAnnotateEdit(!!event.data.active);
        return;
      }
      if (event.data?.type === "thymos-annotate-place") {
        onPlaceNoteChangeRef.current?.(!!event.data.active);
        return;
      }
      if (event.data?.type === "thymos-annotate-open") {
        const spec = event.data.spec;
        if (!spec || typeof spec.id !== "string") {
          onAnnotateOpenRef.current?.(null);
          return;
        }
        noteOpenRef.current = true;
        ignoreUnlockUntilRef.current = performance.now() + 500;
        if (lockTimerRef.current) {
          window.clearTimeout(lockTimerRef.current);
          lockTimerRef.current = 0;
        }
        document.documentElement.classList.remove("splat-look");
        setIsLocked(false);
        if (document.pointerLockElement) {
          try {
            document.exitPointerLock();
          } catch {}
        }
        onAnnotateOpenRef.current?.({
          id: spec.id,
          text: typeof spec.text === "string" ? spec.text : "",
          image: typeof spec.image === "string" ? spec.image : "",
        });
        return;
      }
      if (event.data?.type === "thymos-load-failed") {
        onLoadFailedRef.current?.();
        return;
      }
      if (event.data?.type !== "thymos-settled") return;
      raise(100);
    };

    window.addEventListener("message", onMessage);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("message", onMessage);
    };
  }, [splat.src]);

  const sendInput = useCallback((enabled: boolean) => {
    try {
      const win = frameRef.current?.contentWindow as
        | (Window & { __thymosInputEnabled?: boolean })
        | null;
      if (win) win.__thymosInputEnabled = enabled;
    } catch {}
    frameRef.current?.contentWindow?.postMessage(
      { type: "thymos-input", enabled },
      window.location.origin,
    );
  }, []);

  const postFrame = useCallback((data: Record<string, unknown>) => {
    try {
      frameRef.current?.contentWindow?.postMessage(
        data,
        window.location.origin,
      );
    } catch {}
  }, []);

  useEffect(() => {
    const url = lookPaused ? placeUrl : null;
    postFrame(
      url
        ? { type: "thymos-prop", op: "arm", url }
        : { type: "thymos-prop", op: "clear" },
    );
  }, [lookPaused, placeUrl, postFrame]);

  useImperativeHandle(
    ref,
    () => ({
      captureFrame: () =>
        new Promise((resolve) => {
          if (captureWaitRef.current) captureWaitRef.current("");
          let timer = 0;
          const finish = (url: string) => {
            window.clearTimeout(timer);
            resolve(url);
          };
          timer = window.setTimeout(() => {
            if (captureWaitRef.current === finish) {
              captureWaitRef.current = null;
              resolve("");
            }
          }, 900);
          captureWaitRef.current = finish;
          postFrame({ type: "thymos-snapshot" });
        }),
      savePose: (key) => {
        postFrame({ type: "thymos-pose", op: "save", key });
      },
      restorePose: (key) => {
        postFrame({ type: "thymos-pose", op: "restore", key });
      },
      resetPose: () => {
        postFrame({ type: "thymos-pose", op: "spawn" });
      },
      send: (data) => postFrame(data),
      toggleMeasure: () => toggleMeasureRef.current(),
      pauseLook: () => pauseLookRef.current(),
      resumeLook: () => resumeLookRef.current(),
    }),
    [postFrame],
  );

  const setInteractive = useCallback(
    (next: boolean) => {
      if (isActiveRef.current === next) return;
      if (!next) {
        try {
          releaseMoveKeys(frameRef.current?.contentWindow ?? null);
          frameRef.current?.contentWindow?.postMessage(
            { type: "thymos-halt" },
            window.location.origin,
          );
        } catch {}
      }
      isActiveRef.current = next;
      setIsActive(next);
      onActiveChangeRef.current?.(next);
      sendInput(!isTouch && next && !noteOpenRef.current);
    },
    [isTouch, sendInput],
  );

  const syncInteractive = useCallback(() => {
    const live =
      inViewRef.current === undefined ? atHero() : inViewRef.current;
    const next =
      canLookRef.current &&
      isReadyRef.current &&
      !document.hidden &&
      (isFullRef.current || live);
    setInteractive(next);
  }, [setInteractive]);

  useEffect(() => {
    syncInteractive();
    window.addEventListener("scroll", syncInteractive, { passive: true });
    document.addEventListener("visibilitychange", syncInteractive);
    const lenis = getLenis();
    lenis?.on("scroll", syncInteractive);
    return () => {
      window.removeEventListener("scroll", syncInteractive);
      document.removeEventListener("visibilitychange", syncInteractive);
      lenis?.off("scroll", syncInteractive);
    };
  }, [isReady, isFull, canLook, inView, syncInteractive]);

  useEffect(() => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    const origin = window.location.origin;
    const send = () => {
      try {
        win.postMessage({ type: "thymos-fullscreen", full: isFull }, origin);
      } catch {}
    };
    const frame = window.requestAnimationFrame(send);
    return () => window.cancelAnimationFrame(frame);
  }, [isFull, isReady]);

  const sendTouch = useCallback(() => {
    try {
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-touch", enabled: isTouchRef.current },
        window.location.origin,
      );
    } catch {}
  }, []);

  const sendJoystick = useCallback((x: number, y: number) => {
    if (x || y) onUserActivityRef.current?.();
    try {
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-joystick", x, y },
        window.location.origin,
      );
    } catch {}
  }, []);

  const sendLookTouch = useCallback(
    (phase: "start" | "move" | "end", id: number, x: number, y: number) => {
      if (noteOpenRef.current || placeNoteRef.current) return;
      if (phase !== "end") onUserActivityRef.current?.();
      try {
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-look-touch", phase, id, x, y },
          window.location.origin,
        );
      } catch {}
    },
    [],
  );

  useEffect(() => {
    sendTouch();
    const frame = window.requestAnimationFrame(() => {
      sendTouch();
      window.setTimeout(sendTouch, 80);
      window.setTimeout(sendTouch, 400);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isTouch, isReady, splat.src, sendTouch]);

  useEffect(() => {
    if (!isReady) return;
    const enabled = allowMeasure && tool === "measure";
    const send = () => postFrame({ type: "thymos-measure", enabled });
    send();
    const t1 = window.setTimeout(send, 80);
    const t2 = window.setTimeout(send, 400);
    const t3 = window.setTimeout(send, 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isReady, tool, splat.src, postFrame, allowMeasure]);

  useEffect(() => {
    if (!isReady || tool === "measure") return;
    const send = () => {
      try {
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-annotate-place", active: !!placeNote },
          window.location.origin,
        );
      } catch {}
    };
    send();
    const t1 = window.setTimeout(send, 80);
    const t2 = window.setTimeout(send, 400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isReady, tool, splat.src, placeNote]);

  useEffect(() => {
    if (!isReady || tool === "measure" || !annotateDraft) return;
    try {
      frameRef.current?.contentWindow?.postMessage(
        {
          type: "thymos-annotate-update",
          id: annotateDraft.id,
          text: annotateDraft.text,
          image: annotateDraft.image || "",
        },
        window.location.origin,
      );
    } catch {}
  }, [
    isReady,
    tool,
    splat.src,
    annotateDraft?.id,
    annotateDraft?.text,
    annotateDraft?.image,
  ]);

  useEffect(() => {
    if (!isReady || tool === "measure" || !annotateRemoveId) return;
    try {
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-annotate-remove", id: annotateRemoveId },
        window.location.origin,
      );
    } catch {}
    onAnnotateRemovedRef.current?.();
  }, [isReady, tool, splat.src, annotateRemoveId]);

  const cancelPendingLock = useCallback(() => {
    if (!lockTimerRef.current) return;
    window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = 0;
  }, []);

  const dropLookLock = useCallback(() => {
    cancelPendingLock();
    ignoreUnlockUntilRef.current = performance.now() + 500;
    document.documentElement.classList.remove("splat-look");
    setIsLocked(false);
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {}
    }
  }, [cancelPendingLock]);

  const releaseLookCursor = useCallback(() => {
    cursorFreeRef.current = true;
    setCursorFree(true);
    setIsLocked(false);
    document.documentElement.classList.remove("splat-look");
  }, []);

  /** Seat + Esc stands into walk. The browser still drops pointer lock on Esc. */
  const standFromEsc = useCallback(() => {
    if (escStandsRef.current?.() !== true) return false;
    stoodAtRef.current = performance.now();
    ignoreUnlockUntilRef.current = performance.now() + 800;
    releaseLookCursor();
    return true;
  }, [releaseLookCursor]);
  const standFromEscRef = useRef(standFromEsc);
  standFromEscRef.current = standFromEsc;

  const pauseLook = useCallback(() => {
    if (performance.now() - stoodAtRef.current < 800) return;
    if (!escPausesRef.current || lookPausedRef.current) return;
    cursorFreeRef.current = false;
    setCursorFree(false);
    lookPausedRef.current = true;
    pausedAtRef.current = performance.now();
    setLookPaused(true);
    onLookPausedChangeRef.current?.(true);
    dropLookLock();
    try {
      releaseMoveKeys(frameRef.current?.contentWindow ?? null);
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-halt" },
        window.location.origin,
      );
    } catch {}
    sendInput(false);
  }, [dropLookLock, sendInput]);
  pauseLookRef.current = pauseLook;

  const resumeLook = useCallback(() => {
    if (!lookPausedRef.current) return;
    cursorFreeRef.current = false;
    setCursorFree(false);
    lookPausedRef.current = false;
    setLookPaused(false);
    // A pause and resume in one tick batch into no render, so the input effect never re-runs.
    if (!isTouchRef.current && isActiveRef.current) sendInput(true);
    onLookPausedChangeRef.current?.(false);
    // The gizmo lives in the iframe. Walking again must drop the selection,
    // otherwise the arrows stay in the room after Esc.
    if (escToggleRef.current) {
      postFrame({ type: "thymos-planner", op: "deselect" });
    }
  }, [sendInput, postFrame]);
  resumeLookRef.current = resumeLook;

  toggleMeasureRef.current = () => {
    if (!chainMeasureRef.current || !isActiveRef.current) return;
    const next = !measuringRef.current;
    measuringRef.current = next;
    onChainMeasureChangeRef.current?.(next);
    if (next) {
      measureHeldPauseRef.current = !lookPausedRef.current;
      if (measureHeldPauseRef.current) pauseLookRef.current();
    } else if (measureHeldPauseRef.current) {
      measureHeldPauseRef.current = false;
      resumeLookRef.current();
    }
    frameRef.current?.contentWindow?.postMessage(
      { type: "thymos-prop", op: "measure", on: next },
      window.location.origin,
    );
  };

  const closeNote = useCallback(() => {
    onAnnotateOpenRef.current?.(null);
    try {
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-annotate-click", close: true },
        window.location.origin,
      );
    } catch {}
  }, []);

  // Live viewer: cursor gone, mouse is look. Overlay / place-mode give the
  // page cursor back and must not look.
  useEffect(() => {
    if (!isActive || isTouch || annotateEdit) {
      // canLook just flipped on this click, but isActive is still the
      // previous render. Dropping the lock here cancels the pointer
      // lock that click requested, and the next request is no longer
      // a user gesture - so the game never starts.
      const lockPending =
        !isActive &&
        !isTouch &&
        !annotateEdit &&
        canLookRef.current &&
        isReadyRef.current &&
        !document.hidden &&
        (isFullRef.current ||
          (inViewRef.current === undefined ? atHero() : inViewRef.current));
      if (!lockPending) dropLookLock();
      return;
    }

    const capture = lockHost;
    if (!capture) return;

    const lookLive = !veilOn && !placeNote && !lookPaused && !noteOpen;
    const skipLock = splat.src.includes("edit=1") && placeNote;
    const bump = () => onUserActivityRef.current?.();
    const origin = window.location.origin;
    let lastArm = 0;

    const locked = () => document.pointerLockElement === capture;

    const armLook = () => {
      if (lookPausedRef.current) return;
      if (!lookLive || skipLock || noteOpenRef.current) return;
      if (locked()) return;
      const now = performance.now();
      if (now - lastArm < 280) return;
      lastArm = now;
      requestLookLock(capture);
    };

    const pointerOnCapture = (event: { clientX: number; clientY: number }) => {
      const rect = capture.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        nx: (event.clientX - rect.left) / w,
        ny: (event.clientY - rect.top) / h,
      };
    };

    const onMove = (event: MouseEvent) => {
      if (lookPausedRef.current) return;
      if (!lookLive || noteOpenRef.current) return;
      armLook();
      const dx = event.movementX;
      const dy = event.movementY;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      bump();
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-look", dx, dy },
        origin,
      );
    };

    let hoverFrame = 0;
    const onPlaceMove = (event: PointerEvent) => {
      if (!placeNote) return;
      const at = pointerOnCapture(event);
      if (hoverFrame) return;
      hoverFrame = window.requestAnimationFrame(() => {
        hoverFrame = 0;
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-annotate-hover", ...at },
          origin,
        );
      });
    };

    let lastDown = { t: 0, x: 0, y: 0 };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (lookPausedRef.current) {
        event.preventDefault();
        if (escToggleRef.current) {
          const at = pointerOnCapture(event);
          propPointRef.current = at;
          const now = performance.now();
          // pointerdown.detail is the click count in Chrome, but some
          // browsers leave it at 1. Time + distance is the reliable check.
          const repeat =
            event.detail >= 2 ||
            (now - lastDown.t < 450 &&
              Math.hypot(at.x - lastDown.x, at.y - lastDown.y) < 12);
          lastDown = { t: now, x: at.x, y: at.y };
          frameRef.current?.contentWindow?.postMessage(
            {
              type: "thymos-prop",
              op: measuringRef.current ? "mark" : "drop",
              x: at.x,
              y: at.y,
              clicks: repeat ? 2 : 1,
            },
            origin,
          );
          return;
        }
        resumeLookRef.current();
        return;
      }
      event.preventDefault();
      lastArm = 0;
      bump();

      const at = pointerOnCapture(event);
      const aimCenter = lookLive && !placeNote;

      if (pageNoteRef.current) {
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-annotate-click", center: false, ...at },
          origin,
        );
        return;
      }

      if (noteOpenRef.current) {
        closeNote();
        return;
      }

      if (lookLive) armLook();

      if (toolRef.current === "measure" && allowMeasureRef.current) {
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-measure-click", center: aimCenter, ...at },
          origin,
        );
        return;
      }

      if (!placeNote && !openNotesRef.current) return;

      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-annotate-click", center: aimCenter, ...at },
        origin,
      );
    };

    const onWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null;
        if (
          lookPausedRef.current &&
          escToggleRef.current &&
          !measuringRef.current &&
          !target?.closest("[data-splat-ui]")
        ) {
        if (event.cancelable) event.preventDefault();
        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 16;
        else if (event.deltaMode === 2) delta *= 400;
        const gap = Math.max(-0.04, Math.min(0.04, -delta * 0.0001));
        if (!gap) return;
        const at = propPointRef.current;
        frameRef.current?.contentWindow?.postMessage(
          {
            type: "thymos-prop",
            op: "nudge",
            mode: "gap",
            x: at.x,
            y: at.y,
            delta: gap,
          },
          origin,
        );
        return;
      }
      if (!isFullRef.current) return;
      if (event.cancelable) event.preventDefault();
    };

    const onContext = (event: Event) => event.preventDefault();

    if (lookLive) {
      document.documentElement.classList.add("splat-look");
      setIsLocked(true);
      armLook();
      capture.addEventListener("pointerenter", armLook);
      window.addEventListener("mouseenter", armLook);
      window.addEventListener("mousemove", onMove, { passive: true });
    } else {
      dropLookLock();
    }

    if (placeNote) {
      capture.addEventListener("pointermove", onPlaceMove);
    }

    let propFrame = 0;
    let propAt = { x: 0, y: 0 };
    const onPropMove = (event: PointerEvent) => {
      if (!lookPausedRef.current || !escToggleRef.current) return;
      propAt = pointerOnCapture(event);
      propPointRef.current = propAt;
      if (propFrame) return;
      propFrame = window.requestAnimationFrame(() => {
        propFrame = 0;
        const at = propAt;
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-prop", op: "move", x: at.x, y: at.y },
          origin,
        );
      });
    };
    capture.addEventListener("pointermove", onPropMove);
    const onPropUp = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (!lookPausedRef.current || !escToggleRef.current) return;
      frameRef.current?.contentWindow?.postMessage(
        { type: "thymos-prop", op: "up" },
        origin,
      );
    };
    capture.addEventListener("pointerup", onPropUp);
    window.addEventListener("pointerup", onPropUp);

    capture.addEventListener("pointerdown", onPointerDown);
    capture.addEventListener("contextmenu", onContext);
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });

    return () => {
      cancelPendingLock();
      ignoreUnlockUntilRef.current = performance.now() + 500;
      document.documentElement.classList.remove("splat-look");
      setIsLocked(false);
      if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
      if (propFrame) window.cancelAnimationFrame(propFrame);
      capture.removeEventListener("pointerenter", armLook);
      capture.removeEventListener("pointerdown", onPointerDown);
      capture.removeEventListener("pointermove", onPlaceMove);
      capture.removeEventListener("pointermove", onPropMove);
      capture.removeEventListener("pointerup", onPropUp);
      window.removeEventListener("pointerup", onPropUp);
      capture.removeEventListener("contextmenu", onContext);
      window.removeEventListener("mouseenter", armLook);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("wheel", onWheel, true);
      if (document.pointerLockElement === capture) {
        try {
          document.exitPointerLock();
        } catch {}
      }
    };
  }, [
    isActive,
    isTouch,
    lockHost,
    tool,
    annotateEdit,
    splat.src,
    veilOn,
    placeNote,
    lookPaused,
    noteOpen,
    cancelPendingLock,
    closeNote,
    dropLookLock,
  ]);

  // WASD on host (iframe is often unfocused).
  useEffect(() => {
    if (!isActive) return;

    const bump = () => onUserActivityRef.current?.();

    const onHostKey = (event: KeyboardEvent) => {
      if (lookPausedRef.current) return;
      if (annotateEditRef.current || noteOpenRef.current) return;
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      if (!VIEWER_CODES.has(event.code)) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const moveCode =
        event.code === "Space" ? event.code : moveCodeFor(event.code);
      if (lockMoveRef.current) {
        const walks =
          event.type === "keydown" &&
          !event.repeat &&
          moveCode !== "Space" &&
          moveCode !== "ShiftLeft" &&
          moveCode !== "ShiftRight" &&
          MOVE_CODES.has(moveCode);
        if (walks && onLockedMoveRef.current?.(moveCode)) {
          lockMoveRef.current = false;
          standMoveRef.current = moveCode;
        }
        return;
      }
      if (
        event.type === "keyup" &&
        standMoveRef.current &&
        moveCode === standMoveRef.current
      ) {
        const code = standMoveRef.current;
        standMoveRef.current = null;
        event.preventDefault();
        window.setTimeout(() => {
          try {
            frameRef.current?.contentWindow?.dispatchEvent(
              new KeyboardEvent("keyup", {
                key: keyForMoveCode(code),
                code,
                bubbles: true,
                cancelable: true,
              }),
            );
          } catch {}
        }, 0);
        return;
      }
      event.preventDefault();
      if (event.type === "keydown") {
        const el = captureRef.current;
        if (
          el &&
          document.pointerLockElement !== el &&
          !splat.src.includes("edit=1") &&
          !placeNote
        ) {
          requestLookLock(el);
        }
        bump();
      }
      const moveKey =
        event.code === "Space" ? event.key : keyForMoveCode(moveCode);
      try {
        frameRef.current?.contentWindow?.dispatchEvent(
          new KeyboardEvent(event.type, {
            key: moveKey,
            code: moveCode,
            bubbles: true,
            cancelable: true,
            shiftKey: event.shiftKey,
            repeat: event.repeat,
          }),
        );
      } catch {}
    };

    const onFrameKey = (event: KeyboardEvent) => {
      const code = moveCodeFor(event.code);
      if (!MOVE_CODES.has(code) && !MOVE_CODES.has(event.code)) return;
      event.preventDefault();
      if (event.type === "keydown") bump();
    };

    let doc: Document | null = null;
    try {
      doc = frameRef.current?.contentDocument ?? null;
    } catch {
      doc = null;
    }

    doc?.addEventListener("keydown", onFrameKey);
    window.addEventListener("keydown", onHostKey, true);
    window.addEventListener("keyup", onHostKey, true);

    return () => {
      doc?.removeEventListener("keydown", onFrameKey);
      window.removeEventListener("keydown", onHostKey, true);
      window.removeEventListener("keyup", onHostKey, true);
    };
  }, [isActive, splat.src, placeNote]);

  useEffect(() => {
    if (!isActive) return;
    const capture = captureRef.current;
    const onLockChange = () => {
      if (document.pointerLockElement === capture) {
        cursorFreeRef.current = false;
        setCursorFree(false);
        setIsLocked(true);
        document.documentElement.classList.add("splat-look");
        return;
      }
      if (performance.now() < ignoreUnlockUntilRef.current) return;
      if (noteOpenRef.current) return;
      if (standFromEscRef.current()) return;
      if (performance.now() - stoodAtRef.current < 800) return;
      if (escPausesRef.current) {
        pauseLookRef.current();
        return;
      }
      /* ESC drops pointer lock and may swallow the key. Leave fullscreen
       * on that gesture - not when a note overlay unlocks look on purpose.
       * Entering fullscreen also drops the lock; ignoreUnlockUntil covers that. */
      if (isFullRef.current) exitFullscreenRef.current();
    };
    document.addEventListener("pointerlockchange", onLockChange);
    return () => document.removeEventListener("pointerlockchange", onLockChange);
  }, [isActive, lockHost]);

  useEffect(() => {
    const live = !isTouch && isActive && !veilOn && !lookPaused;
    sendInput(live);
    if (veilOn) {
      cancelPendingLock();
      dropLookLock();
      try {
        releaseMoveKeys(frameRef.current?.contentWindow ?? null);
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-halt" },
          window.location.origin,
        );
      } catch {}
    }
  }, [
    isActive,
    isTouch,
    veilOn,
    lookPaused,
    sendInput,
    cancelPendingLock,
    dropLookLock,
  ]);

  // Iframe steals wheel. Apply the first delta; scroll position drops look.
  useEffect(() => {
    let raf = 0;
    let pendingX = 0;
    let pendingY = 0;

    const flush = () => {
      raf = 0;
      const dx = pendingX;
      const dy = pendingY;
      pendingX = 0;
      pendingY = 0;
      if (!dx && !dy) return;
      if (!applyPageWheel(dx, dy)) window.scrollBy(dx, dy);
      syncInteractive();
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;

      if (event.data?.type !== "thymos-wheel") return;
      if (isFullRef.current) return;

      const deltaMode = Number(event.data.deltaMode) || 0;
      let dx = Number(event.data.deltaX) || 0;
      let dy = Number(event.data.deltaY) || 0;
      if (deltaMode === 1) {
        dx *= 100 / 6;
        dy *= 100 / 6;
      } else if (deltaMode === 2) {
        dx *= window.innerWidth;
        dy *= window.innerHeight;
      }
      if (!dx && !dy) return;

      pendingX += dx;
      pendingY += dy;
      if (!raf) raf = window.requestAnimationFrame(flush);
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [setInteractive, syncInteractive]);

  useEffect(() => {
    if (!isFull) return;
    const poke = () => {
      window.setTimeout(() => {
        if (!isFullRef.current || !landscapePhone()) return;
        if (!viewerInBrowserFullscreen(cellRef.current)) return;
        landscapeStretchRef.current?.();
        landscapeStretchRef.current = stretchForLandscapeFullscreen();
        window.setTimeout(() => {
          landscapeStretchRef.current?.();
          landscapeStretchRef.current = null;
        }, 600);
      }, 50);
    };
    window.addEventListener("orientationchange", poke);
    screen.orientation?.addEventListener("change", poke);
    return () => {
      window.removeEventListener("orientationchange", poke);
      screen.orientation?.removeEventListener("change", poke);
    };
  }, [isFull]);

  useEffect(() => {
    if (!isFull) return;

    const previous = document.body.style.overflow;
    // Locking overflow in the same turn as requestFullscreen stops Chrome
    // from sliding the landscape tab strip off. Wait until that pass finishes.
    const id = window.setTimeout(() => {
      document.body.style.overflow = "hidden";
    }, 500);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = previous;
    };
  }, [isFull]);

  useLayoutEffect(() => {
    const cell = cellRef.current;
    if (!cell) return;

    const clearDock = () => {
      cell.style.position = "";
      cell.style.left = "";
      cell.style.top = "";
      cell.style.width = "";
      cell.style.height = "";
      cell.style.borderRadius = "";
      cell.style.visibility = "";
    };

    if (isFull) {
      clearDock();
      return;
    }
    if (!dockTo) {
      clearDock();
      cell.style.visibility = "hidden";
      return;
    }

    let lastSize = "";
    let radius = window.getComputedStyle(dockTo).borderRadius;
    const place = () => {
      const r = dockTo.getBoundingClientRect();
      const width = Math.round(r.width);
      const height = Math.round(r.height);
      cell.style.position = "fixed";
      cell.style.left = `${r.left}px`;
      cell.style.top = `${r.top}px`;
      cell.style.width = `${width}px`;
      cell.style.height = `${height}px`;
      cell.style.borderRadius = radius;
      cell.style.visibility = width < 2 || height < 2 ? "hidden" : "";
      const size = `${width}x${height}`;
      if (size === lastSize) return;
      lastSize = size;
      postFrame({ type: "thymos-resize" });
    };
    const placeWithRadius = () => {
      radius = window.getComputedStyle(dockTo).borderRadius;
      place();
    };

    placeWithRadius();
    const ro = new ResizeObserver(placeWithRadius);
    ro.observe(dockTo);
    window.addEventListener("resize", placeWithRadius);
    window.addEventListener("scroll", place, { passive: true });
    const lenis = getLenis();
    lenis?.on("scroll", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", placeWithRadius);
      window.removeEventListener("scroll", place);
      lenis?.off("scroll", place);
    };
  }, [dockTo, isFull, isReady, postFrame]);

  useLayoutEffect(() => {
    if (!isReady || isFull || !dockTo) return;
    if (skipDockFadeRef.current) {
      skipDockFadeRef.current = false;
      return;
    }
    setDockHandoff(true);
  }, [dockTo, isReady, isFull]);

  useEffect(() => {
    if (!dockHandoff) return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled) return;
      poseWaitRef.current = null;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!cancelled) setDockHandoff(false);
        });
      });
    };
    poseWaitRef.current = reveal;
    const fallback = window.setTimeout(reveal, 280);
    return () => {
      cancelled = true;
      poseWaitRef.current = null;
      window.clearTimeout(fallback);
    };
  }, [dockHandoff]);

  function enterFullscreen() {
    if (!isActiveRef.current) return;
    const cell = cellRef.current;
    if (!cell) return;
    if (viewerInBrowserFullscreen(cell)) {
      setIsFull(true);
      return;
    }
    // Browser drops pointer lock while entering the top layer.
    ignoreUnlockUntilRef.current = performance.now() + 800;
    const landscape = landscapePhone();
    landscapeStretchRef.current?.();
    landscapeStretchRef.current = landscape ? stretchForLandscapeFullscreen() : null;
    // Portrait can cover before the browser captures the frame. In landscape
    // that cover is only as tall as the toolbar viewport, so Chrome never
    // sees the content view grow and leaves the address bar and tabs up.
    if (!landscape) flushSync(() => setIsFull(true));
    const pending = requestViewerFullscreen(cell);
    if (!pending) {
      landscapeStretchRef.current?.();
      landscapeStretchRef.current = null;
      setIsFull(true);
      return;
    }
    if (landscape) setIsFull(true);
    void pending
      .then(() => {
        window.setTimeout(() => {
          landscapeStretchRef.current?.();
          landscapeStretchRef.current = null;
        }, 600);
      })
      .catch(() => {
        landscapeStretchRef.current?.();
        landscapeStretchRef.current = null;
        if (!viewerInBrowserFullscreen(cell)) setIsFull(true);
      });
  }

  function exitFullscreen() {
    landscapeStretchRef.current?.();
    landscapeStretchRef.current = null;
    if (activeFullscreenElement()) {
      void exitDocumentFullscreen()?.catch(() => setIsFull(false));
      return;
    }
    setIsFull(false);
  }

  enterFullscreenRef.current = enterFullscreen;
  exitFullscreenRef.current = exitFullscreen;

  function toggleFullscreen() {
    if (isFull) exitFullscreen();
    else enterFullscreen();
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (annotateEditRef.current) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (
        (event.code === "PageUp" || event.code === "PageDown") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        measuringRef.current &&
        chainMeasureRef.current
      ) {
        event.preventDefault();
        const now = performance.now();
        const hold = nudgeHoldRef.current;
        if (!event.repeat || hold.code !== event.code) {
          nudgeHoldRef.current = { code: event.code, t0: now };
        }
        const elapsed = now - nudgeHoldRef.current.t0;
        const step =
          elapsed < 400 ? 1 : elapsed < 800 ? 3 : elapsed < 1300 ? 6 : 10;
        const sign = event.code === "PageUp" ? 1 : -1;
        const at = propPointRef.current;
        frameRef.current?.contentWindow?.postMessage(
          {
            type: "thymos-prop",
            op: "depth",
            x: at.x,
            y: at.y,
            delta: sign * step * 0.01,
          },
          window.location.origin,
        );
        return;
      }

      const nudgeKey = (
        {
          ArrowLeft: ["yaw", -1],
          ArrowRight: ["yaw", 1],
          ArrowUp: ["pitch", -1],
          ArrowDown: ["pitch", 1],
          PageUp: ["gap", 1],
          PageDown: ["gap", -1],
        } as const
      )[event.code as "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "PageUp" | "PageDown"];
      if (
        nudgeKey &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        lookPausedRef.current &&
        escToggleRef.current &&
        !measuringRef.current
      ) {
        event.preventDefault();
        const now = performance.now();
        const hold = nudgeHoldRef.current;
        if (!event.repeat || hold.code !== event.code) {
          nudgeHoldRef.current = { code: event.code, t0: now };
        }
        const elapsed = now - nudgeHoldRef.current.t0;
        const step =
          elapsed < 400 ? 1 : elapsed < 800 ? 3 : elapsed < 1300 ? 6 : 10;
        const [mode, sign] = nudgeKey;
        const at = propPointRef.current;
        frameRef.current?.contentWindow?.postMessage(
          {
            type: "thymos-prop",
            op: "nudge",
            mode,
            x: at.x,
            y: at.y,
            delta: mode === "gap" ? sign * step * 0.01 : sign * step,
          },
          window.location.origin,
        );
        return;
      }

      if (
        (event.code === "Delete" || event.code === "Backspace") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        measuringRef.current &&
        chainMeasureRef.current
      ) {
        event.preventDefault();
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-prop", op: "unmark" },
          window.location.origin,
        );
        return;
      }

      if (
        (event.code === "Delete" || event.code === "Backspace") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        lookPausedRef.current &&
        escToggleRef.current
      ) {
        event.preventDefault();
        frameRef.current?.contentWindow?.postMessage(
          { type: "thymos-prop", op: "remove" },
          window.location.origin,
        );
        return;
      }

      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.code === "KeyC" && allowMeasureRef.current && isActiveRef.current && isReadyRef.current) {
        event.preventDefault();
        event.stopPropagation();
        postFrame({ type: "thymos-measure-clear" });
        return;
      }
      const isM = event.code === "KeyM";
      const isZ = event.code === "KeyZ";
      const isF = event.code === "KeyF";
      const isEsc = event.key === "Escape";
      if (!isM && !isZ && !isF && !isEsc) return;
      if (!isReadyRef.current) return;

      if (isM) {
        if (!isActiveRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        if (chainMeasureRef.current) {
          toggleMeasureRef.current();
          return;
        }
        if (onAnnotateToggleRef.current) {
          onAnnotateToggleRef.current();
          return;
        }
        if (!allowMeasureRef.current) return;
        onMeasureToggleRef.current?.();
        return;
      }

      if (isZ) {
        if (!isActiveRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        try {
          frameRef.current?.contentWindow?.postMessage(
            { type: "thymos-zoom", dir: 1, wrap: true },
            window.location.origin,
          );
        } catch {}
        return;
      }

      if (isEsc) {
        if (chainMeasureRef.current && measuringRef.current) {
          measuringRef.current = false;
          measureHeldPauseRef.current = false;
          onChainMeasureChangeRef.current?.(false);
          frameRef.current?.contentWindow?.postMessage(
            { type: "thymos-prop", op: "measure", on: false },
            window.location.origin,
          );
        }
        if (noteOpenRef.current) {
          event.preventDefault();
          onAnnotateOpenRef.current?.(null);
          try {
            frameRef.current?.contentWindow?.postMessage(
              { type: "thymos-annotate-click", close: true },
              window.location.origin,
            );
          } catch {}
          return;
        }
        if (escPausesRef.current && isActiveRef.current) {
          event.preventDefault();
          if (lookPausedRef.current && escToggleRef.current) {
            if (onEscapeRef.current?.()) return;
            resumeLookRef.current();
            return;
          }
          // Pointer Lock exits on Esc before or during this keydown. That same
          // press only pauses; a later Esc resumes, same as a click on the room.
          if (
            lookPausedRef.current &&
            escResumesRef.current &&
            performance.now() - pausedAtRef.current > 200
          ) {
            resumeLookRef.current();
            return;
          }
          // Seated: stand into walk. This Esc also releases pointer lock, so
          // don't pause - a later click or move key captures the mouse again.
          if (
            !lookPausedRef.current &&
            (standFromEscRef.current() ||
              performance.now() - stoodAtRef.current < 800)
          ) {
            return;
          }
          if (!lookPausedRef.current) pauseLookRef.current();
          return;
        }
        if (!isFullRef.current) return;
        event.preventDefault();
        exitFullscreenRef.current();
        return;
      }

      if (!allowFullscreenRef.current) return;

      event.preventDefault();
      if (isFullRef.current) {
        exitFullscreenRef.current();
        return;
      }
      enterFullscreenRef.current();
    };

    window.addEventListener("keydown", onKey, true);
    let doc: Document | null = null;
    try {
      doc = frameRef.current?.contentDocument ?? null;
    } catch {
      doc = null;
    }
    doc?.addEventListener("keydown", onKey, true);

    return () => {
      window.removeEventListener("keydown", onKey, true);
      doc?.removeEventListener("keydown", onKey, true);
    };
  }, [isReady, isFull]);

  const cellClass = [
    styles.cell,
    fill ? styles.cellFill : "",
    isFull ? styles.cellFull : "",
    !isFull && dockTo ? styles.cellDocked : "",
    isTouch ? styles.cellTouch : "",
  ]
    .filter(Boolean)
    .join(" ");

  // Stay in-tree on fullscreen - portaling/remounting reloads the iframe.
  // Docking is position:fixed over the target panel for the same reason.
  return (
    <>
      <div
        className={styles.fullPlaceholder}
        style={{ display: isFull ? undefined : "none" }}
        aria-hidden="true"
      />
      <div ref={cellRef} className={cellClass}>
        <div className={styles.viewport}>
          {walkHint && <p className={styles.walkHint} role="status">{t("viewer.hintWalk")}</p>}
          <div
            className={[
              styles.scene,
              veilOn ? styles.sceneVeiled : "",
              pauseBlur && lookPaused ? styles.scenePaused : "",
              dockHandoff ? styles.sceneHandoff : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
          <iframe
            ref={frameRef}
            id={`splat-${splat.id}`}
            className={[styles.frame, isReady ? styles.frameReady : ""]
              .filter(Boolean)
              .join(" ")}
            title={t(splat.titleKey)}
            src={splat.src}
            allow="fullscreen; xr-spatial-tracking; pointer-lock"
            loading="eager"
            tabIndex={-1}
            aria-hidden={!isReady}
            onLoad={sendTouch}
          />

          {/* Block splat picks/drags. At top this lifts so look+WASD reach the iframe. */}
          {!isActive ? (
            <div className={styles.shield} aria-hidden="true" />
          ) : null}

          {corner && isFull && !isTouch ? (
            <div className={styles.cornerSlot}>{corner}</div>
          ) : isReady && allowFullscreen && (isFull || isTouch) ? (
            <button
              type="button"
              className={styles.fullscreen}
              onClick={toggleFullscreen}
              aria-pressed={isFull}
              aria-label={
                isFull ? t("viewer.fullscreenExit") : t("viewer.fullscreenEnter")
              }
            >
              {isFull ? (
                isTouch ? (
                  t("viewer.fullscreenExit")
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={styles.fKey}
                      src={`/tenzo/${encodeURIComponent("F key.png")}`}
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                    />
                    <span className={styles.exitSlash} aria-hidden="true">
                      /
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={`${styles.fKey} ${styles.escKey}`}
                      src="/tenzo/esc.webp"
                      alt=""
                      width={48}
                      height={48}
                      decoding="async"
                    />
                    <span>{t("viewer.fullscreenExit")}</span>
                  </>
                )
              ) : (
                t("viewer.fullscreenEnter")
              )}
            </button>
          ) : null}

          {!isTouch ? (
            <div
              ref={(el) => {
                captureRef.current = el;
                setLockHost((prev) => (prev === el ? prev : el));
              }}
              className={[
                styles.lookCapture,
                lookPaused || noteOpen ? styles.lookFree : "",
                cursorFree ? styles.lookUnlocked : "",
                isActive && !annotateEdit && !veilOn ? "" : styles.lookIdle,
                placeNote || (lookPaused && placeUrl) ? styles.lookPlacing : "",
                isLocked && !placeNote && !lookPaused && !noteOpen
                  ? styles.lookLocked
                  : "",
                !crosshair ? styles.lookNoCrosshair : "",
                isLocked && !placeNote && tool === "measure"
                  ? styles.lookLockedMeasure
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-no-snap=""
            />
          ) : (
            <TouchLookSurface
              enabled={isActive}
              joyHeldRef={joyHeldRef}
              frameRef={frameRef}
              onLook={sendLookTouch}
              onZoom={(dir) => {
                try {
                  frameRef.current?.contentWindow?.postMessage(
                    { type: "thymos-zoom", dir, wrap: false },
                    window.location.origin,
                  );
                } catch {}
              }}
              onTap={(x, y) => {
                try {
                  frameRef.current?.contentWindow?.postMessage(
                    {
                      type:
                        tool === "measure" && allowMeasure
                          ? "thymos-measure-click"
                          : "thymos-annotate-click",
                      x,
                      y,
                      jump: !lockMoveRef.current,
                      open: openNotesRef.current,
                    },
                    window.location.origin,
                  );
                } catch {}
              }}
            />
          )}
          {showMoveStick && !veilOn && (!lockMove || onLockedMove) ? (
            <TouchMoveStick
              label={t("tenzo.instructionsMove")}
              measureLabel={t("tenzo.instructionsMeasure")}
              measureTip={t("viewer.tipMeasure")}
              clearLabel={t("viewer.clearMeasurements")}
              hasMeasurements={hasMeasurements}
              measuring={tool === "measure"}
              onMeasure={allowMeasure && onMeasureToggle ? () => {
                if (hasMeasurements) postFrame({ type: "thymos-measure-clear" });
                else onMeasureToggleRef.current?.();
              } : undefined}
              onMove={sendJoystick}
              onHeld={(held) => {
                joyHeldRef.current = held;
              }}
            />
          ) : null}
          {perfAuto && perfShown ? (
            // it shows up when the scene runs slowly, so its tip opens by itself that first time
            <Tip text={t("viewer.tipPerf")} once="shap3d-tip-perf">
            <button
              type="button"
              className={[
                styles.perfToggle,
                perfOn ? styles.perfToggleOn : styles.perfToggleOff,
              ].join(" ")}
              aria-pressed={perfOn}
              aria-label={perfOn ? "Performance mode on" : "Performance mode off"}
              data-no-snap=""
              data-splat-ui=""
              onPointerDown={(event) => {
                event.stopPropagation();
                try {
                  document.exitPointerLock();
                } catch {}
              }}
              onClick={(event) => {
                event.stopPropagation();
                const next = !perfOn;
                if (onPerfLock) {
                  onPerfLock(next);
                  return;
                }
                try {
                  frameRef.current?.contentWindow?.postMessage(
                    { type: "thymos-perf-set", on: next },
                    window.location.origin,
                  );
                } catch {}
              }}
            >
              P
            </button>
            </Tip>
          ) : null}
          {isReady && allowMeasure && tool === "measure" && !veilOn ? (
            <p className={styles.measureHint} role="note">
              <svg
                className={styles.measureHintIcon}
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" fill="currentColor" />
                <circle cx="12" cy="7.25" r="1.15" fill="#0b1012" />
                <rect
                  x="10.85"
                  y="10.2"
                  width="2.3"
                  height="7.1"
                  rx="1.15"
                  fill="#0b1012"
                />
              </svg>
              <span>{t("viewer.measureHint")}</span>
            </p>
          ) : null}
          </div>
          {veilOn ? (
            <div
              className={[
                styles.overlay,
                overlayStart && !annotateDraft ? styles.overlayStart : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                if (!isReady) return;
                if (annotateDraft) {
                  event.preventDefault();
                  closeNote();
                  return;
                }
                requestLookLock(captureRef.current);
              }}
            >
              {annotateDraft ? (
                <div
                  className={styles.noteCard}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  {annotateDraft.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      className={styles.notePhoto}
                      src={annotateDraft.image}
                      alt=""
                    />
                  ) : null}
                  {annotateDraft.text ? (
                    <p className={styles.noteBody}>{annotateDraft.text}</p>
                  ) : null}
                </div>
              ) : (
                overlayStart
              )}
            </div>
          ) : null}
          {/* Above the start overlay, so the bar fades and the prompt is already there. */}
          <div
            className={[
              styles.cover,
              coverTone === "light" ? styles.coverLight : "",
              coverClear && !loadError ? styles.coverClear : "",
              ((isReady && !coverHold) || unveil) && !loadError
                ? styles.coverOut
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-hidden={((isReady && !coverHold) || unveil) && !loadError}
          >
            {loadError ? (
              <div className={styles.loadError}>
                <p className={styles.loadErrorText}>{t("tenzo.loaderFail")}</p>
                <button
                  type="button"
                  className={styles.loadRetry}
                  onClick={() => window.location.reload()}
                >
                  {t("tenzo.loaderRetry")}
                </button>
              </div>
            ) : (
              <div
                className={styles.load}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(loadProgress)}
                aria-label={t("tenzo.loaderLabel")}
              >
                <div className={styles.loadTrack}>
                  <div
                    className={styles.loadFill}
                    style={{ width: `${loadProgress}%` }}
                  />
                </div>
                <span className={styles.loadPct}>{Math.round(loadProgress)}%</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
});

SplatStage.displayName = "SplatStage";

export default SplatStage;
