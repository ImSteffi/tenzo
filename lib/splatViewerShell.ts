/** Shared iframe chrome for SuperSplat (hosted /ss proxy + local hero). */

export const SPLAT_VIEWER_EARLY = `
<script id="thymos-splat-mute">
(() => {
  const silent = () => {};
  console.log = silent;
  console.info = silent;
  console.debug = silent;
  console.warn = silent;
})();
</script>
<script id="thymos-splat-lock-gate">
(() => {
  // Never take a real pointer lock (needs a click). Spoof lock while the
  // host enables input so SuperSplat applies mouse-look + WASD instantly.
  const embedded = window.parent !== window;
  if (!embedded) return;

  window.__thymosInputEnabled = false;
  let lockTarget = null;

  const proto = Document.prototype;
  const native = Object.getOwnPropertyDescriptor(proto, "pointerLockElement")
    || Object.getOwnPropertyDescriptor(HTMLDocument.prototype, "pointerLockElement");
  const nativeGet = native && native.get ? native.get : function () { return null; };

  try {
    Object.defineProperty(proto, "pointerLockElement", {
      configurable: true,
      enumerable: true,
      get() {
        if (window.__thymosInputEnabled) {
          return lockTarget || document.querySelector("canvas");
        }
        return nativeGet.call(this);
      },
    });
  } catch {}

  Element.prototype.requestPointerLock = function () {
    lockTarget = this;
  };

  const release = () => {
    if (window.__thymosInputEnabled) return;
    if (!nativeGet.call(document)) return;
    try {
      document.exitPointerLock();
    } catch {}
  };

  document.addEventListener("pointerlockchange", release);
  setInterval(release, 200);
})();
</script>
<script id="thymos-splat-ready">
(() => {
  let sent = false;
  let firstFrameFired = false;
  let loaderDoneAt = 0;

  const postProgress = (n, whole) => {
    // Loader text is file bytes. Bytes are the first quarter of the job.
    // whole is the painted frame, which is allowed to mean 100.
    const value = whole ? n : Math.min(25, n * 0.25);
    try {
      window.parent.postMessage(
        { type: "thymos-progress", progress: value },
        "*",
      );
    } catch {}
  };

  const loaderTextEl = () =>
    document.getElementById("loadingText") ||
    document.querySelector(".sse-loadingText");

  const readLoaderPct = () => {
    const text = (loaderTextEl()?.textContent ?? "").trim();
    const match = text.match(/(\\d{1,3})\\s*%/);
    if (match) return Math.min(100, Math.max(0, Number(match[1])));
    const bar = document.querySelector(".sse-loadingBar");
    const width = bar ? parseFloat(bar.style.width) : NaN;
    if (Number.isFinite(width)) return Math.min(100, Math.max(0, width));
    return null;
  };

  const notify = () => {
    if (sent) return;
    sent = true;
    postProgress(100, true);
    try {
      window.parent.postMessage({ type: "thymos-ready" }, "*");
    } catch {}
  };

  // SuperSplat hides the canvas (--canvas-opacity:0) behind a poster until
  // progress resolves. If we tell the host "ready" too early, the marketing
  // veil lifts onto a blank white frame for many seconds.
  const revealCanvas = () => {
    try {
      document.documentElement.style.setProperty("--canvas-opacity", "1");
      const poster = document.getElementById("poster");
      if (poster) poster.style.display = "none";
    } catch {}
  };

  const loadingWrap = () =>
    document.getElementById("loadingWrap") ||
    document.querySelector(".sse-loadingWrap");

  const loaderFinished = () => {
    const wrap = loadingWrap();
    if (!wrap) return false;
    const hidden =
      wrap.hidden ||
      wrap.classList.contains("hidden") ||
      wrap.classList.contains("sse-hidden");
    if (!hidden) return false;
    const text = (loaderTextEl()?.textContent ?? "").trim();
    if (/\\d{1,3}\\s*%/.test(text) && !/^100\\s*%$/.test(text)) return false;
    return true;
  };

  const markReady = () => {
    if (sent) return;
    revealCanvas();
    notify();
  };

  const prevFirstFrame = window.firstFrame;
  window.firstFrame = () => {
    firstFrameFired = true;
    try {
      window.__thymosFirstFrame = true;
    } catch {}
    try {
      if (typeof prevFirstFrame === "function") prevFirstFrame();
    } catch {}
    markReady();
  };

  const boot = () => {
    let lastPct = -1;
    const pushPct = () => {
      const n = readLoaderPct();
      if (n == null || n === lastPct) return;
      lastPct = n;
      postProgress(n);
    };

    const loadingText = loaderTextEl();
    if (loadingText) {
      new MutationObserver(pushPct).observe(loadingText, {
        characterData: true,
        childList: true,
        subtree: true,
      });
    }

    const poll = setInterval(() => {
      pushPct();
      if (sent) {
        clearInterval(poll);
        return;
      }

      if (firstFrameFired) {
        markReady();
        clearInterval(poll);
        return;
      }

      if (loaderFinished()) {
        if (!loaderDoneAt) loaderDoneAt = Date.now();
        // Loader UI gone but firstFrame late - force paint, then unlock host.
        revealCanvas();
        if (Date.now() - loaderDoneAt > 1200) {
          markReady();
          clearInterval(poll);
        }
      }
    }, 100);

    setTimeout(() => clearInterval(poll), 120000);
    // Last-resort unlock so the host page is never stuck forever.
    setTimeout(() => {
      revealCanvas();
      markReady();
      // thymos-ready does not lift the host cover. Settled does.
      try {
        window.parent.postMessage({ type: "thymos-settled" }, "*");
      } catch {}
    }, 45000);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
</script>
`;

export const SPLAT_VIEWER_INJECT = `
<style id="thymos-splat-chrome">
  #viewerBranding,
  #viewerTitle,
  #timelineContainer,
  #play,
  #pause,
  #orbitCamera,
  #flyCamera,
  #fpsCamera,
  #arMode,
  #vrMode,
  #showCollision,
  #info,
  #settings,
  #walkHint,
  #settingsPanel,
  #infoPanel,
  #annotationNav,
  #tooltip,
  #enterFullscreen,
  #exitFullscreen,
  .sse-enterFullscreen,
  .sse-exitFullscreen,
  #joystickBase,
  #joystickBase.hidden,
  .sse-joystick,
  .sse-joystickBase,
  .sse-viewerBranding,
  .sse-viewerTitle,
  .sse-timelineContainer,
  .sse-controlsHint,
  .sse-controlsWrap,
  .sse-buttonsContainer,
  .sse-annotationNav,
  .sse-infoPanel,
  .sse-settingsPanel,
  .sse-tooltip,
  .sse-xrModal {
    display: none !important;
  }

  #buttonsContainer > .buttonGroup:has(#play),
  #buttonsContainer > .buttonGroup:has(#orbitCamera) {
    display: none !important;
  }

  #poster {
    display: none !important;
  }

  #loadingWrap {
    opacity: 0 !important;
    visibility: hidden !important;
    pointer-events: none !important;
  }
</style>
<link rel="stylesheet" href="/splat-controls.css?v=ssv-26" />
<script src="/dimensions-overlay.js?v=ssv-18"></script>
<script src="/annotations-overlay.js?v=ssv-29"></script>
<script src="/splat-controls.js?v=ssv-44"></script>
`;

const SPLAT_VIEWER_INJECT_BARE = SPLAT_VIEWER_INJECT.replace(
  '<script src="/annotations-overlay.js?v=ssv-29"></script>\n',
  "",
);

export function wrapSplatViewerHtml(
  html: string,
  options?: { annotations?: boolean },
): string {
  const inject =
    options?.annotations === false
      ? SPLAT_VIEWER_INJECT_BARE
      : SPLAT_VIEWER_INJECT;
  let next = html;
  if (/<head[^>]*>/i.test(next)) {
    next = next.replace(/<head([^>]*)>/i, `<head$1>${SPLAT_VIEWER_EARLY}`);
  } else {
    next = `${SPLAT_VIEWER_EARLY}${next}`;
  }

  if (next.includes("</head>")) {
    next = next.replace("</head>", `${inject}</head>`);
  } else {
    next = `${inject}${next}`;
  }

  return next;
}
