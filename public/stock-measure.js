// Multi-point measure for the stock SuperSplat viewer.
// World units are meters. The label is centimeters: meters * 100.

const CLICK_SLOP = 5;
const MIN_GAP = 0.02;

const svgEl = (name) => document.createElementNS("http://www.w3.org/2000/svg", name);

const formatCm = (meters) => `${(meters * 100).toFixed(2)} cm`;

const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

export function attachStockMeasure(viewer) {
  const button = document.getElementById("measureMode");
  const canvas = viewer?.global?.app?.graphicsDevice?.canvas;
  const cameraEntity = viewer?.global?.camera;
  if (!canvas || !cameraEntity?.camera) return;

  const ui = document.getElementById("ui");
  const overlay = document.createElement("div");
  overlay.id = "stock-measure-overlay";
  const svg = svgEl("svg");
  overlay.appendChild(svg);
  if (ui) ui.before(overlay);
  else document.body.appendChild(overlay);

  const clearBtn = document.createElement("button");
  clearBtn.id = "stock-measure-clear";
  clearBtn.type = "button";
  clearBtn.hidden = true;
  clearBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6M14 11v6"/></svg><span>Measurements</span>`;
  ui?.prepend(clearBtn);

  const style = document.createElement("style");
  style.textContent = `
    #stock-measure-overlay {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      overflow: hidden;
    }
    #stock-measure-overlay svg {
      position: absolute;
      overflow: visible;
    }
    #stock-measure-overlay line {
      stroke: #fff;
      stroke-width: 2;
      stroke-linecap: butt;
    }
    #stock-measure-overlay circle {
      fill: #fff;
    }
    #stock-measure-overlay .stock-measure-label {
      position: absolute;
      left: 0;
      top: 0;
      color: #fff;
      font: 700 13px/1 Arial, sans-serif;
      letter-spacing: 0.01em;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
    }
    #stock-measure-reticle {
      display: none;
      position: fixed;
      left: 0;
      top: 0;
      z-index: 5;
      box-sizing: border-box;
      width: 14px;
      height: 14px;
      margin: 0;
      border: 1.5px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.55);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    html.stock-measuring,
    html.stock-measuring * { cursor: none !important; }
    html.stock-measuring #stock-measure-reticle { display: block; }
    #stock-measure-clear {
      position: fixed;
      top: auto;
      right: max(16px, env(safe-area-inset-right));
      bottom: calc(max(16px, env(safe-area-inset-bottom)) + 34px + 8px);
      z-index: 4;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      padding: 0 12px 0 10px;
      border: 0;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.55);
      color: #fff;
      font: 600 13px/1 Arial, sans-serif;
      cursor: pointer;
    }
    #stock-measure-clear[hidden] { display: none !important; }
    #stock-measure-clear svg { display: block; flex: none; }
  `;
  document.head.appendChild(style);

  let active = false;
  // Each chain is a polyline. A new click extends the last chain.
  const chains = [[]];
  let marks = [];
  let down = null;

  const Vec = cameraEntity.getPosition().constructor;
  const far = new Vec();
  const world = new Vec();
  const screen = new Vec();
  const viewPt = new Vec();

  const collision = () => viewer.inputController?.collision ?? null;

  const pick = (clientX, clientY) => {
    const body = collision();
    if (!body?.queryRay) return null;
    const cam = cameraEntity.camera;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    // getPosition() returns the entity's own vector. Copy it before
    // screenToWorld, which calls getPosition() again and would overwrite it.
    const origin = cameraEntity.getPosition();
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;
    cam.screenToWorld(sx, sy, 1, far);
    let dx = far.x - ox;
    let dy = far.y - oy;
    let dz = far.z - oz;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-8) return null;
    dx /= len;
    dy /= len;
    dz /= len;

    // Same ray as the viewer's own pick: from the camera through the pixel.
    // Starting the ray ahead of the camera skips the surface under the cursor
    // and lands on whatever is behind it.
    const hit = body.queryRay(ox, oy, oz, dx, dy, dz, cam.farClip || 100);
    if (!hit || !Number.isFinite(hit.x)) return null;
    return { x: hit.x, y: hit.y, z: hit.z };
  };

  const rebuild = () => {
    svg.replaceChildren();
    overlay.querySelectorAll(".stock-measure-label").forEach((node) => node.remove());
    marks = [];
    for (const chain of chains) {
      chain.forEach((point, index) => {
        const dot = svgEl("circle");
        dot.setAttribute("r", "4");
        svg.appendChild(dot);
        marks.push({ kind: "dot", el: dot, point });
        if (index === 0) return;
        const prev = chain[index - 1];
        const near = svgEl("line");
        const far = svgEl("line");
        svg.appendChild(near);
        svg.appendChild(far);
        const label = document.createElement("div");
        label.className = "stock-measure-label";
        label.textContent = formatCm(distance(prev, point));
        overlay.appendChild(label);
        marks.push({ kind: "seg", near, far, label, a: prev, b: point });
      });
    }
    clearBtn.hidden = !chains.some((chain) => chain.length >= 2);
  };

  const project = (point) => {
    const cam = cameraEntity.camera;
    world.set(point.x, point.y, point.z);
    let inFront = true;
    const view = cam.viewMatrix;
    if (view?.transformPoint) {
      view.transformPoint(world, viewPt);
      inFront = viewPt.z < -0.05;
    }
    cam.worldToScreen(world, screen);
    const rect = canvas.getBoundingClientRect();
    const device = viewer.global.app.graphicsDevice;
    const srcW = Math.max(1, device.clientRect?.width || canvas.clientWidth || 1);
    const srcH = Math.max(1, device.clientRect?.height || canvas.clientHeight || 1);
    return {
      x: (screen.x / srcW) * rect.width,
      y: (screen.y / srcH) * rect.height,
      visible: inFront && Number.isFinite(screen.x) && Number.isFinite(screen.y),
      rect,
    };
  };

  const frame = () => {
    const rect = canvas.getBoundingClientRect();
    svg.style.left = `${rect.left}px`;
    svg.style.top = `${rect.top}px`;
    svg.style.width = `${rect.width}px`;
    svg.style.height = `${rect.height}px`;
    svg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
    // Same point the click ray uses: the canvas center, not the window center.
    reticle.style.left = `${rect.left + rect.width / 2}px`;
    reticle.style.top = `${rect.top + rect.height / 2}px`;
    for (const mark of marks) {
      if (mark.kind === "dot") {
        const at = project(mark.point);
        mark.el.style.display = at.visible ? "" : "none";
        if (at.visible) {
          mark.el.setAttribute("cx", String(at.x));
          mark.el.setAttribute("cy", String(at.y));
        }
        continue;
      }
      const a = project(mark.a);
      const b = project(mark.b);
      const on = a.visible && b.visible;
      mark.near.style.display = on ? "" : "none";
      mark.far.style.display = on ? "" : "none";
      mark.label.hidden = !on;
      if (!on) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      // The label stays horizontal, so a vertical line only needs the text
      // height cleared and a horizontal line needs the text width.
      const text = mark.label.textContent || "";
      const box = mark.label.getBoundingClientRect();
      const labelW = Math.max(box.width, text.length * 8);
      const labelH = Math.max(box.height, 16);
      const gap = (Math.abs(ux) * labelW + Math.abs(uy) * labelH) / 2 + 14;
      const trim = Math.min(gap, len / 2);
      const show = trim < len / 2 - 0.5;
      mark.near.style.display = show ? "" : "none";
      mark.far.style.display = show ? "" : "none";
      mark.near.setAttribute("x1", String(a.x));
      mark.near.setAttribute("y1", String(a.y));
      mark.near.setAttribute("x2", String(mx - ux * trim));
      mark.near.setAttribute("y2", String(my - uy * trim));
      mark.far.setAttribute("x1", String(mx + ux * trim));
      mark.far.setAttribute("y1", String(my + uy * trim));
      mark.far.setAttribute("x2", String(b.x));
      mark.far.setAttribute("y2", String(b.y));
      mark.label.style.transform = `translate(${mx + rect.left}px, ${my + rect.top}px) translate(-50%, -50%)`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  const addPoint = (point) => {
    const chain = chains[chains.length - 1];
    const prev = chain[chain.length - 1];
    if (prev && distance(prev, point) < MIN_GAP) return;
    chain.push(point);
    rebuild();
  };

  const reticle = document.createElement("div");
  reticle.id = "stock-measure-reticle";
  reticle.setAttribute("aria-hidden", "true");
  document.body.appendChild(reticle);

  const placeAtCenter = () => {
    const rect = canvas.getBoundingClientRect();
    const hit = pick(rect.left + rect.width / 2, rect.top + rect.height / 2);
    if (hit) addPoint(hit);
  };

  const setActive = (on, silent) => {
    active = !!on;
    button?.classList.toggle("active", active);
    button?.setAttribute("aria-pressed", active ? "true" : "false");
    document.documentElement.classList.toggle("stock-measuring", active);
    window.dispatchEvent(
      new CustomEvent("tenzo-measure", { detail: { on: active } }),
    );
    if (!silent && window.parent !== window) {
      window.parent.postMessage(
        { type: "tenzo:measure", enabled: active },
        window.location.origin,
      );
    }
  };

  button?.addEventListener("click", (event) => {
    event.stopPropagation();
    setActive(!active);
  });

  window.addEventListener("tenzo-measure-reset", () => {
    if (!active) return;
    setActive(false, true);
  });

  clearBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    chains.splice(0, chains.length, []);
    rebuild();
  });

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!active || event.button !== 0) return;
      if (document.pointerLockElement === canvas) {
        // Native locked mouse-look stays active; measure the real crosshair.
        event.preventDefault();
        event.stopImmediatePropagation();
        placeAtCenter();
        return;
      }
      down = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
      // The viewer's mouse source treats an unreleased left button as a drag
      // and orbits on the next move, so the new point slides off the surface.
      // Swallow the left button. Right-drag still orbits, wheel still zooms.
      event.stopImmediatePropagation();
      if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!down || event.pointerId !== down.id || down.moved) return;
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > CLICK_SLOP) {
        down.moved = true;
      }
    },
    true,
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (!active || !down || event.pointerId !== down.id || event.button !== 0) return;
      const click = !down.moved;
      down = null;
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      if (!click) return;
      event.stopPropagation();
      const hit = pick(event.clientX, event.clientY);
      if (hit) addPoint(hit);
    },
    true,
  );

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target instanceof Element ? event.target.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.code === "KeyM") {
        event.preventDefault();
        event.stopImmediatePropagation();
        setActive(!active);
        return;
      }
      if (event.code === "KeyC") {
        event.preventDefault();
        event.stopImmediatePropagation();
        chains.splice(0, chains.length, []);
        rebuild();
      }
    },
    true,
  );

  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== "Escape") return;
    const chain = chains[chains.length - 1];
    if (chain.length > 0) {
      chains.push([]);
      return;
    }
    if (chains.length > 1) {
      chains.pop();
      chains.pop();
      chains.push([]);
      rebuild();
    }
  });
}
