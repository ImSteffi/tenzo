// Stock boot from playcanvas/supersplat-viewer v1.31.2 (src/index.html).
// URL params win: ?content= ?settings= ?collision= ?poster= ?skybox=
import { attachStockPerformance } from "/stock-performance.js?v=6";
import { attachStockSession } from "/stock-session.js?v=4";
import { main } from "/hero-viewer/index.js?v=quality-venue-centre-1";
import { attachStockMeasure } from "/stock-measure.js?v=11";

const createImage = (url) => {
  const img = new Image();
  img.src = url;
  return img;
};

const url = new URL(location.href);
const posterUrl = url.searchParams.get("poster");
const skyboxUrl = url.searchParams.get("skybox");
const collisionUrl =
  url.searchParams.get("collision") ?? url.searchParams.get("voxel");
const settingsUrl = url.searchParams.get("settings") ?? "./settings.json";
const contentUrl = url.searchParams.get("content") ?? "./scene.compressed.ply";
const renderer = url.searchParams.has("webgl") ? "webgl" : "webgpu";
const budgetParam = url.searchParams.get("budget");

const config = {
  poster: posterUrl && createImage(posterUrl),
  skyboxUrl,
  collisionUrl,
  contentUrl,
  contentFilename: null,
  contents: fetch(contentUrl),
  noui: url.searchParams.has("noui"),
  noanim: url.searchParams.has("noanim"),
  nofx: url.searchParams.has("nofx"),
  hpr: url.searchParams.has("hpr")
    ? ["", "1", "true", "enable"].includes(url.searchParams.get("hpr"))
    : undefined,
  ministats: url.searchParams.has("ministats"),
  colorize: url.searchParams.has("colorize"),
  renderer,
  aa: url.searchParams.has("aa"),
  budget: budgetParam !== null ? Number(budgetParam) : undefined,
  heatmap: url.searchParams.has("heatmap"),
  fullload: url.searchParams.has("fullload"),
  debug: url.searchParams.has("debug"),
  lang: url.searchParams.get("lang"),
};

if (config.poster) {
  const poster = document.getElementById("poster");
  if (poster) {
    poster.style.setProperty("--poster-url", `url(${config.poster.src})`);
    poster.style.display = "block";
    poster.style.filter = "blur(40px)";
  }
  document.documentElement.style.setProperty("--canvas-opacity", "0");
}

const settings = await fetch(settingsUrl).then((response) => response.json());

const canvas = document.getElementById("application-canvas");

const viewer = await main(canvas, settings, config);
attachStockMeasure(viewer);
attachStockPerformance(viewer, canvas);
const { events, state } = viewer.global;
const parentOrigin = window.location.origin;
const postParent = (type, extra) => {
  if (window.parent !== window) window.parent.postMessage({ type, ...extra }, parentOrigin);
};
const session = attachStockSession(viewer, canvas, {
  onActive(active) {
    if (!active) onLeaveViewer();
    postParent(active ? "tenzo:viewer-enter" : "tenzo:viewer-exit");
  },
  onReady() { postParent("tenzo:viewer-ready"); },
});
window.addEventListener("message", (event) => {
  if (event.origin !== parentOrigin || event.source !== window.parent) return;
  if (event.data?.type === "tenzo:viewer-cover") session.close();
  if (event.data?.type === "tenzo:viewer-ping" && session.isReady()) postParent("tenzo:viewer-ready");
});

// F and Z replace the hidden SuperSplat buttons. requestFullscreen has to run
// in this keydown: a postMessage to the parent drops user activation and the
// browser rejects it. The parent page paints the same table over the embed;
// this copy only shows once this document itself is fullscreen.
const KEYS = [
  ["WASD", "move"],
  ["MOUSE", "look"],
  ["SPACE", "jump"],
  ["M", "measure"],
  ["C", "clear measurements"],
  ["Z", "zoom"],
  ["F", "fullscreen"],
];
// Four stops: three zoom-ins, the fourth press is the unzoomed fov again.
const MAGS = [1, 2, 4, 8];
let zoomStep = 0;
const zoomedFov = (fov) => {
  const mag = MAGS[zoomStep] || 1;
  if (!(mag > 1) || typeof fov !== "number") return fov;
  const half = (fov * Math.PI) / 360;
  return Math.max(14, (Math.atan(Math.tan(half) / mag) * 360) / Math.PI);
};
const armZoom = () => {
  const pose = viewer.cameraManager?.camera;
  if (!pose) return false;
  if (pose._tenzoZoom) return true;
  if (typeof pose.fov !== "number") return false;
  let rest = pose.fov;
  Object.defineProperty(pose, "fov", {
    configurable: true,
    enumerable: true,
    get() {
      return zoomedFov(rest);
    },
    set(v) {
      if (typeof v !== "number" || !Number.isFinite(v)) return;
      // Walk mode writes the unzoomed fov every frame. Ignore an echo of the
      // zoomed value, which is what a mode change reads back off this getter.
      if (Math.abs(v - zoomedFov(rest)) < 0.05) return;
      rest = v;
    },
  });
  pose._tenzoZoom = true;
  return true;
};
events.on("firstFrame", armZoom);

const legend = document.createElement("div");
legend.id = "tenzo-keys";
legend.setAttribute("aria-label", "Viewer controls");
legend.hidden = true;
legend.innerHTML = `
  <div class="tenzo-keys-grid">
    <div class="tenzo-keys-status" hidden></div>
    <div class="tenzo-keys-grow">
      <div class="tenzo-keys-clip"></div>
    </div>
    <span class="tenzo-keys-key">I</span><span class="tenzo-keys-hint"></span>
  </div>
`;
document.body.appendChild(legend);
const legendStyle = document.createElement("style");
legendStyle.textContent = `
  #tenzo-keys {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 6;
    padding: 10px 14px;
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    color: #fff;
    font: 500 13px/20px Arial, sans-serif;
    pointer-events: none;
  }
  #tenzo-keys[hidden] { display: none !important; }
  #tenzo-keys .tenzo-keys-grid {
    display: grid;
    grid-template-columns: max-content max-content;
    column-gap: 16px;
    align-items: baseline;
  }
  #tenzo-keys .tenzo-keys-status {
    grid-column: 1 / -1;
    margin-bottom: 6px;
    font-weight: 500;
    letter-spacing: 0.04em;
  }
  #tenzo-keys .tenzo-keys-status[hidden] { display: none !important; }
  #tenzo-keys .tenzo-keys-grow {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  #tenzo-keys[data-open="true"] .tenzo-keys-grow { grid-template-rows: 1fr; }
  #tenzo-keys .tenzo-keys-clip {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    overflow: hidden;
    min-height: 0;
    opacity: 0;
    transition: opacity 220ms ease;
  }
  #tenzo-keys[data-open="true"] .tenzo-keys-clip { opacity: 1; }
  #tenzo-keys .tenzo-keys-key {
    font-weight: 500;
    letter-spacing: 0.08em;
    white-space: nowrap;
  }
  #tenzo-keys .tenzo-keys-label,
  #tenzo-keys .tenzo-keys-hint {
    font-weight: 400;
    color: rgba(255, 255, 255, 0.75);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    #tenzo-keys .tenzo-keys-grow,
    #tenzo-keys .tenzo-keys-clip { transition: none; }
  }
`;
document.head.appendChild(legendStyle);
const esc = (value) =>
  String(value).replace(/[&<>"]/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );
let instructionsOpen = false;
let openLabel = "open instructions";
let closeLabel = "close instructions";
const hintEl = () => legend.querySelector(".tenzo-keys-hint");
const paintHint = () => {
  const hint = hintEl();
  if (hint) hint.textContent = instructionsOpen ? closeLabel : openLabel;
  legend.dataset.open = instructionsOpen ? "true" : "false";
  legend.setAttribute("aria-expanded", instructionsOpen ? "true" : "false");
};
const fillLegend = (rows) => {
  if (!Array.isArray(rows)) return;
  const clip = legend.querySelector(".tenzo-keys-clip");
  if (!clip) return;
  clip.innerHTML = rows
    .filter((row) => Array.isArray(row) && row.length >= 2)
    .map(
      ([key, label]) =>
        `<span class="tenzo-keys-key">${esc(key)}</span><span class="tenzo-keys-label">${esc(label)}</span>`,
    )
    .join("");
};
const setInstructions = (open) => {
  instructionsOpen = !!open;
  paintHint();
  postParent("tenzo:instructions", { open: instructionsOpen });
};
const onLeaveViewer = () => {
  if (!instructionsOpen) return;
  setInstructions(false);
};
fillLegend(KEYS);
paintHint();
window.addEventListener("message", (event) => {
  if (event.origin !== parentOrigin) return;
  if (event.data?.type !== "tenzo:keys") return;
  fillLegend(event.data.rows);
  if (typeof event.data.open === "string") openLabel = event.data.open;
  if (typeof event.data.close === "string") closeLabel = event.data.close;
  if (typeof event.data.measuring === "string") {
    const status = legend.querySelector(".tenzo-keys-status");
    if (status) status.textContent = event.data.measuring;
  }
  paintHint();
});
window.addEventListener("tenzo-measure", (event) => {
  const status = legend.querySelector(".tenzo-keys-status");
  if (status) status.hidden = !event.detail?.on;
});
document.addEventListener("fullscreenchange", () => {
  legend.hidden = !document.fullscreenElement || state.inputMode === "touch";
});
const toggleFullscreen = () => {
  // Invoke the original SuperSplat button, including its mobile fallback.
  document.getElementById(state.isFullscreen ? "exitFullscreen" : "enterFullscreen")?.click();
};

window.addEventListener(
  "keydown",
  (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "KeyF") {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleFullscreen();
      return;
    }
    if (event.code === "KeyI") {
      event.preventDefault();
      event.stopImmediatePropagation();
      setInstructions(!instructionsOpen);
      return;
    }
    if (event.code !== "KeyZ") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!armZoom()) return;
    zoomStep = (zoomStep + 1) % MAGS.length;
    const pose = viewer.cameraManager?.camera;
    const cam = viewer.global?.camera?.camera;
    if (cam && pose) cam.fov = pose.fov;
    viewer.global.app.renderNextFrame = true;
  },
  true,
);
