import { main } from "/hero-viewer/index.js";

// A 3D tour as a stage: no controls and no input of its own. The page that frames it places the camera
// (window.__stage.set) and the picture is drawn again only then. ?tour=<name> names the tour. Its scene.sog and settings.json
// live in /<name>/, unless ?content= and ?settings= say where they are instead: a path on this site, or a scene on our CDN.
// With ?anim the viewer flies its own inspection of the scan, round and through it, and the page only starts and stops it
// (window.__stage.play).
const params = new URLSearchParams(location.search);
const tour = (params.get("tour") ?? "").replace(/[^a-z0-9-]/gi, "");
const anim = params.has("anim");
// ?dpr= caps how many device pixels are drawn per CSS pixel: a scan in motion costs by the pixel, and past this it is not seen.
const dprCap = Number(params.get("dpr")) || 0;
const ours = (url) => typeof url === "string" && ((url.startsWith("/") && !url.startsWith("//")) || url.startsWith("https://d28zzqy0iyovbz.cloudfront.net/"));
const contentUrl = ours(params.get("content")) ? params.get("content") : `/${tour}/scene.sog`;
const settingsUrl = ours(params.get("settings")) ? params.get("settings") : `/${tour}/settings.json`;

async function start() {
  if (!tour) throw new Error("No tour named");
  const response = await fetch(settingsUrl);
  if (!response.ok) throw new Error("Settings unavailable");
  const settings = await response.json();
  const config = {
    poster: null,
    skyboxUrl: null,
    contentUrl,
    contentFilename: contentUrl.split("/").pop(),
    contents: fetch(contentUrl),
    noui: true,
    noanim: !anim,
    nofx: false,
    renderer: "webgl",
    aa: false,
    lang: "en",
  };
  window.sse = { config, settings };
  const canvas = document.getElementById("application-canvas");
  const viewer = await main(canvas, settings, config);
  window.__ssv = viewer;
  // Ready at the first frame. A small scene can have drawn it before this line is reached, so the wait also ends on its own.
  if (!viewer.inputController) {
    await Promise.race([
      new Promise((resolve) => viewer.global.events.once("firstFrame", resolve)),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  }
  const { app, camera } = viewer.global;
  if (dprCap) app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio, dprCap);
  let pose = null;
  // The viewer's own controls place the camera every frame; this places it again just before the frame is drawn.
  app.on("prerender", () => {
    if (!pose) return;
    camera.setPosition(pose[0], pose[1], pose[2]);
    camera.setEulerAngles(pose[4] ?? 0, pose[3], 0);
  });
  const { state } = viewer.global;
  if (anim) { state.cameraMode = "anim"; state.animationPaused = false; }
  window.__stage = {
    /** the viewer's own flight: on or off */
    play(on) {
      state.animationPaused = !on;
      app.renderNextFrame = true;
    },
    /** how wide the camera sees, in degrees across */
    lens(degrees) {
      camera.camera.fov = degrees;
      app.renderNextFrame = true;
    },
    /** x, y, z, yaw and pitch in degrees */
    set(x, y, z, yaw, pitch = 0) {
      pose = [x, y, z, yaw, pitch];
      app.renderNextFrame = true;
    },
  };
  parent.postMessage({ stage: "ready", tour }, location.origin);
}

start().catch((error) => {
  console.error("Stage failed to load", error);
  parent.postMessage({ stage: "failed", tour }, location.origin);
});
