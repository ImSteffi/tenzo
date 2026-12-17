import { main } from "./index.js";

const CONTENT = [
  "splat/scene.sog",
  "splat/scene.compressed.ply",
  "splat/scene.ply",
  "splat/scene.splat",
];

const COLLISION = ["splat/collision.glb"];

const MOVE_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

function isTouch() {
  try {
    return window.matchMedia("(pointer: coarse)").matches;
  } catch {
    return "ontouchstart" in window;
  }
}

async function fileOk(url) {
  try {
    const head = await fetch(url, { method: "HEAD", cache: "no-store" });
    if (head.ok) return true;
    if (head.status === 404 || head.status === 410) return false;
  } catch {
    /* HEAD often missing on static hosts */
  }
  try {
    const get = await fetch(url, {
      method: "GET",
      headers: { Range: "bytes=0-0" },
      cache: "no-store",
    });
    return get.ok;
  } catch {
    return false;
  }
}

async function firstOk(urls) {
  for (const url of urls) {
    if (await fileOk(url)) return url;
  }
  return null;
}

function armWalk() {
  const fps = document.getElementById("fpsCamera");
  if (fps && !fps.classList.contains("hidden")) {
    fps.click();
    return;
  }
  const fly = document.getElementById("flyCamera");
  if (fly) fly.click();
}

function requestLook(canvas) {
  if (!canvas?.requestPointerLock) return;
  // Plain lock. unadjustedMovement sticks and then snaps back on a
  // laptop trackpad.
  try {
    const out = canvas.requestPointerLock();
    if (out && typeof out.catch === "function") out.catch(() => {});
  } catch {}
}

function bootStorage() {
  try {
    localStorage.setItem("gamingControls", "true");
    localStorage.setItem("performanceMode", "false");
  } catch {}
}

function show(el) {
  if (el) el.hidden = false;
}

function hide(el) {
  if (el) el.hidden = true;
}

function stillLoading() {
  const wrap = document.getElementById("loadingWrap");
  if (!wrap) return false;
  return !wrap.classList.contains("hidden");
}

async function startViewer(contentUrl, collisionUrl) {
  bootStorage();

  window.sse = {
    config: {
      poster: null,
      skyboxUrl: null,
      collisionUrl,
      contentUrl,
      contentFilename: null,
      contents: fetch(contentUrl),
      noui: false,
      noanim: true,
      nofx: false,
      hpr: undefined,
      ministats: false,
      colorize: false,
      renderer: "webgl",
      aa: false,
      budget: undefined,
      heatmap: false,
      fullload: false,
      debug: false,
      lang: "en",
    },
    settings: fetch("./settings.json").then((r) => r.json()),
  };

  const canvas = document.getElementById("application-canvas");
  const settings = await window.sse.settings;
  await main(canvas, settings, window.sse.config);

  const gate = document.getElementById("tenzo-gate");
  const enter = document.getElementById("tenzo-enter");
  const touch = isTouch();

  const ready = () => {
    document.documentElement.style.setProperty("--canvas-opacity", "1");
    armWalk();
    if (touch) {
      hide(gate);
      return;
    }
    show(gate);
  };

  const wait = window.setInterval(() => {
    if (stillLoading()) return;
    window.clearInterval(wait);
    ready();
  }, 120);
  window.setTimeout(() => {
    window.clearInterval(wait);
    ready();
  }, 45000);

  if (!touch && enter && canvas) {
    const go = (event) => {
      if (event) event.preventDefault();
      hide(gate);
      armWalk();
      requestLook(canvas);
    };
    enter.addEventListener("pointerdown", go);
    canvas.addEventListener("pointerdown", () => {
      if (!gate.hidden) return;
      requestLook(canvas);
    });
    window.addEventListener("keydown", (event) => {
      if (!MOVE_CODES.has(event.code)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!gate.hidden) hide(gate);
      armWalk();
    });
  }
}

async function boot() {
  const empty = document.getElementById("tenzo-empty");
  const contentUrl = await firstOk(CONTENT);
  if (!contentUrl) {
    document.body.classList.add("tenzo-missing");
    show(empty);
    return;
  }
  hide(empty);
  const ui = document.getElementById("ui");
  if (ui) ui.hidden = false;
  const collisionUrl = await firstOk(COLLISION);
  await startViewer(contentUrl, collisionUrl);
}

boot().catch((err) => {
  console.error(err);
  show(document.getElementById("tenzo-empty"));
});
