import { main } from "/hero-viewer/index.js?v=8";

// The scene comes from TENZO_SCENE_DIR on the server (see app/hero-viewer), served at /hero-viewer/splat-on/<file>.
// A LOD scene (lod-meta.json) wins over a single scene.sog when both are there.
const SCENE = "/hero-viewer/splat-on/";
const DEFAULT_CONTENT = [SCENE + "lod-meta.json", SCENE + "scene.sog"];
const DEFAULT_COLLISION = [SCENE + "scene.voxel.json"];

function bootScene() {
  let scene = "";
  try {
    scene = new URLSearchParams(location.search).get("scene") || "";
  } catch {}
  if (scene === "splat-on") {
    return {
      content: DEFAULT_CONTENT,
      collision: DEFAULT_COLLISION,
      apartment: true,
    };
  }
  return {
    content: DEFAULT_CONTENT,
    collision: DEFAULT_COLLISION,
    apartment: false,
  };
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

function bootStorage() {
  try {
    localStorage.setItem("gamingControls", "true");
    localStorage.setItem("performanceMode", "false");
    localStorage.setItem("highQuality", "true");
  } catch {}
}

async function pickRenderer() {
  try {
    if (navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) return "webgpu";
    }
  } catch {
    /* WebGL below */
  }
  return "webgl";
}

async function startViewer(contentUrl, collisionUrl, apartment) {
  bootStorage();
  const contents = fetch(contentUrl);
  const renderer = await pickRenderer();

  window.sse = {
    config: {
      apartmentWalk: false,
      poster: null,
      skyboxUrl: null,
      collisionUrl,
      contentUrl,
      contentFilename: contentUrl.split("/").pop() || null,
      contents,
      noui: false,
      noanim: true,
      nofx: false,
      hpr: undefined,
      ministats: false,
      colorize: false,
      renderer,
      aa: false,
      budget: undefined,
      heatmap: false,
      fullload: false,
      debug: false,
      lang: "en",
    },
    settings: fetch(apartment ? SCENE + "settings.json" : "/hero-settings.json").then((r) => r.json()),
  };

  const canvas = document.getElementById("application-canvas");
  const settings = await window.sse.settings;
  const viewer = await main(canvas, settings, window.sse.config);
  window.__ssv = viewer;
  window.__thymosViewer = viewer;
  window.dispatchEvent(new Event("ssv-ready"));
}

function reportLoadFailed() {
  try {
    window.__thymosLoadFailed = true;
  } catch {}
  let n = 0;
  const send = () => {
    try {
      window.parent.postMessage(
        { type: "thymos-load-failed" },
        "*",
      );
    } catch {}
    if (++n < 10) window.setTimeout(send, 300);
  };
  send();
}

async function boot() {
  const scene = bootScene();
  const contentUrl = await firstOk(scene.content);
  if (!contentUrl) {
    reportLoadFailed();
    return;
  }
  const collisionUrl = await firstOk(scene.collision);
  await startViewer(contentUrl, collisionUrl, scene.apartment);
}

boot().catch(() => {
  reportLoadFailed();
});
