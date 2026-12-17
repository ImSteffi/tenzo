(() => {
  const NOTES = (() => {
    try {
      const notes = new URLSearchParams(window.location.search).get("notes");
      return notes && /^[a-z0-9-]{1,40}$/.test(notes) ? notes : "";
    } catch {
      return "";
    }
  })();
  const ANNOTATIONS_URL = NOTES
    ? `/annotations/${NOTES}.json`
    : "/annotations.json";
  const PERSIST_URL = NOTES
    ? `/api/annotations?notes=${NOTES}`
    : "/api/annotations";
  const PIN_HIT_R = 56;
  const CENTER_HIT_R = 88;
  const EDIT = (() => {
    try {
      return new URLSearchParams(window.location.search).get("edit") === "1";
    } catch {
      return false;
    }
  })();
  const STATIC_PINS = (() => {
    try {
      return new URLSearchParams(window.location.search).get("static") === "1";
    } catch {
      return false;
    }
  })();
  /** Keep table-number pins in the scene, but don't show them. */
  const HIDE_NUMBERS = (() => {
    try {
      return new URLSearchParams(window.location.search).get("nonum") === "1";
    } catch {
      return false;
    }
  })();
  const EMBEDDED = window.parent !== window;

  const isAnnotationSpec = (value) => {
    if (!value || typeof value !== "object") return false;
    const imageOk =
      value.image == null ||
      (typeof value.image === "string" &&
        (/^\/annotations\/ann-\d+\.(jpg|jpeg|png|webp)$/.test(value.image) ||
          value.image === ""));
    return (
      typeof value.id === "string" &&
      typeof value.text === "string" &&
      imageOk &&
      Array.isArray(value.position) &&
      value.position.length === 3 &&
      value.position.every((n) => typeof n === "number")
    );
  };

  const getCollision = () => {
    const ssv = window.__ssv || window.__thymosViewer;
    return (
      ssv?.inputController?.collision ??
      ssv?.navCursor?.collision ??
      ssv?.voxelOverlay?.collision
    );
  };

  const postParent = (type, extra) => {
    if (!EMBEDDED) return;
    try {
      window.parent.postMessage(
        { type, ...extra },
        window.location.origin,
      );
    } catch {}
  };

  window.__thymosAttachAnnotations = async (viewer) => {
    if (window.__thymosAnnotations) return window.__thymosAnnotations;
    const app = viewer?.global?.app;
    if (!app) return null;

    try {
      if (viewer.global?.state) viewer.global.state.showAnnotations = false;
    } catch {}

    const overlay = document.createElement("div");
    overlay.id = "annotation-overlay";
    document.body.appendChild(overlay);

    const ghost = document.createElement("div");
    ghost.className = "annotation-pin is-ghost";
    ghost.hidden = true;
    overlay.append(ghost);

    let specs = [];
    let markers = [];
    let marks = window.__thymosAnnotationMarks || {};
    /** Page-owned pins (never persisted). */
    let extras = window.__thymosAnnotationExtras || [];
    const allSpecs = () => specs.concat(extras);
    let placeMode = false;
    let openId = null;
    let previewSeq = 0;

    const cameraEntity = app.root.findComponents("camera")[0]?.entity;
    const Vec3 = cameraEntity
      ? cameraEntity.getPosition().constructor
      : window.pc?.Vec3;
    if (!Vec3) return null;

    const worldScratch = new Vec3();
    const screenScratch = new Vec3();
    const viewScratch = new Vec3();
    const farScratch = new Vec3();
    let frameSpace = null;

    const cssSpace = () => {
      const canvas = app.graphicsDevice.canvas;
      const device = app.graphicsDevice;
      const rect = canvas.getBoundingClientRect();
      return {
        canvas,
        rect,
        srcW: Math.max(1, device.clientRect?.width || canvas.clientWidth || 1),
        srcH: Math.max(1, device.clientRect?.height || canvas.clientHeight || 1),
      };
    };

    const fitOverlay = (rect) => {
      overlay.style.inset = "auto";
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;
    };

    const projectWorld = (camera, x, y, z) => {
      worldScratch.set(x, y, z);
      let inFront = true;
      const view = camera.viewMatrix;
      if (view?.transformPoint) {
        view.transformPoint(worldScratch, viewScratch);
        inFront = viewScratch.z < -Math.max(camera.nearClip || 0.08, 0.08);
      }
      camera.worldToScreen(worldScratch, screenScratch);
      const { rect, srcW, srcH } = frameSpace || cssSpace();
      const sx = (screenScratch.x / srcW) * rect.width;
      const sy = (screenScratch.y / srcH) * rect.height;
      return {
        x: sx,
        y: sy,
        visible: inFront && Number.isFinite(sx) && Number.isFinite(sy),
      };
    };

    const markerScreen = (marker) => {
      const camera = app.root.findComponents("camera")[0]?.entity?.camera;
      if (!camera) return null;
      const [x, y, z] = marker.spec.position;
      return projectWorld(camera, x, y, z);
    };

    const persist = async () => {
      if (!EDIT) return;
      try {
        await fetch(PERSIST_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(specs, null, 2),
        });
      } catch {}
    };

    const open = (id) => {
      openId = id;
      for (const marker of markers) {
        marker.pin.classList.toggle("open", marker.spec.id === id);
        if (marker.card) marker.card.hidden = true;
      }
      const spec = id ? allSpecs().find((item) => item.id === id) : null;
      postParent("thymos-annotate-open", {
        spec: spec
          ? {
              id: spec.id,
              text: spec.text,
              image: spec.image || "",
            }
          : null,
      });
    };

    const fillCard = (card, spec) => {
      card.replaceChildren();
      card.classList.toggle("has-photo", !!spec.image);
      if (spec.image) {
        const photo = document.createElement("img");
        photo.className = "annotation-photo";
        photo.src = spec.image;
        photo.alt = "";
        card.append(photo);
      }
      if (spec.text) {
        const body = document.createElement("div");
        body.className = "annotation-body";
        body.textContent = spec.text;
        card.append(body);
      }
    };

    const MARK_CLASSES = ["is-free", "is-busy", "is-small"];

    const applyMark = (marker) => {
      const mark = marks[marker.spec.id];
      for (const name of MARK_CLASSES) {
        marker.pin.classList.toggle(name, name === `is-${mark}`);
      }
    };

    const clearMarkers = () => {
      for (const marker of markers) {
        marker.pin.remove();
        marker.card?.remove();
      }
      markers = [];
    };

    const pinLabel = (spec) => {
      const text = typeof spec.text === "string" ? spec.text.trim() : "";
      if (!text || text.length > 16) return "click me";
      return text;
    };

    const rebuildMarkers = () => {
      clearMarkers();
      markers = allSpecs().map((spec) => {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "annotation-pin";
        const label = document.createElement("span");
        const title = pinLabel(spec);
        label.textContent = title;
        pin.append(label);
        pin.setAttribute("aria-label", title);
        pin.hidden = true;
        overlay.append(pin);
        const marker = { spec, pin, card: null };
        applyMark(marker);
        if (spec.extra) pin.classList.add("is-seat");
        else if (HIDE_NUMBERS) pin.classList.add("is-stored");
        return marker;
      });
      if (openId && !allSpecs().some((spec) => spec.id === openId)) {
        openId = null;
      }
      for (const marker of markers) {
        marker.pin.classList.toggle("open", marker.spec.id === openId);
      }
    };

    const nearest = (x, y, radius) => {
      let best = null;
      let bestD = radius;
      for (const marker of markers) {
        if (marker.pin.hidden || marker.pin.classList.contains("is-stored")) continue;
        const screen = markerScreen(marker);
        if (!screen?.visible) continue;
        const d = Math.hypot(screen.x - x, screen.y - y);
        if (d < bestD) {
          bestD = d;
          best = marker;
        }
      }
      return best;
    };

    const openNear = (x, y, radius = PIN_HIT_R) => {
      const marker = nearest(x, y, radius);
      if (!marker) return false;
      open(openId === marker.spec.id ? null : marker.spec.id);
      return true;
    };

    const canvasPoint = (x, y) => {
      const canvas = app.graphicsDevice.canvas;
      const rect = canvas.getBoundingClientRect();
      return {
        clientX: rect.left + x,
        clientY: rect.top + y,
      };
    };

    const canvasFromNorm = (nx, ny) => {
      const canvas = app.graphicsDevice.canvas;
      const rect = canvas.getBoundingClientRect();
      return {
        clientX: rect.left + nx * rect.width,
        clientY: rect.top + ny * rect.height,
      };
    };

    const rayFromPointer = (clientX, clientY) => {
      const entity = app.root.findComponents("camera")[0]?.entity;
      const camera = entity?.camera;
      if (!camera || !entity) return null;
      const canvas = app.graphicsDevice.canvas;
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const origin = entity.getPosition();
      camera.screenToWorld(sx, sy, 1, farScratch);
      const dx = farScratch.x - origin.x;
      const dy = farScratch.y - origin.y;
      const dz = farScratch.z - origin.z;
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-8) return null;
      return {
        origin: [origin.x, origin.y, origin.z],
        dir: [dx / len, dy / len, dz / len],
        farClip: camera.farClip,
      };
    };

    const distToCam = (point) => {
      const cam = app.root.findComponents("camera")[0]?.entity?.getPosition();
      if (!cam) return 0;
      return Math.hypot(point[0] - cam.x, point[1] - cam.y, point[2] - cam.z);
    };

    const pullTowardCamera = (point, along) => [
      point[0] - along[0] * 0.03,
      point[1] - along[1] * 0.03,
      point[2] - along[2] * 0.03,
    ];

    const pickFromCollision = (clientX, clientY) => {
      const ray = rayFromPointer(clientX, clientY);
      const collision = getCollision();
      if (!ray || !collision?.queryRay) return null;
      const ox = ray.origin[0] + ray.dir[0] * 0.12;
      const oy = ray.origin[1] + ray.dir[1] * 0.12;
      const oz = ray.origin[2] + ray.dir[2] * 0.12;
      const hit = collision.queryRay(
        ox,
        oy,
        oz,
        ray.dir[0],
        ray.dir[1],
        ray.dir[2],
        ray.farClip,
      );
      if (!hit || !Number.isFinite(hit.x)) return null;
      const dist = Math.hypot(
        hit.x - ray.origin[0],
        hit.y - ray.origin[1],
        hit.z - ray.origin[2],
      );
      if (dist <= 0.15) return null;
      return pullTowardCamera([hit.x, hit.y, hit.z], ray.dir);
    };

    const pickSplatSurface = async (clientX, clientY) => {
      const canvas = app.graphicsDevice.canvas;
      const rect = canvas.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      if (nx < 0 || ny < 0 || nx > 1 || ny > 1) return null;
      const ssv = window.__ssv || window.__thymosViewer;
      const picked = await ssv?.picker?.pickSurface(nx, ny);
      if (!picked?.position) return null;
      const point = [
        picked.position.x,
        picked.position.y,
        picked.position.z,
      ];
      const ray = rayFromPointer(clientX, clientY);
      return ray ? pullTowardCamera(point, ray.dir) : point;
    };

    const pickSurface = async (clientX, clientY) => {
      const splat = await pickSplatSurface(clientX, clientY);
      const mesh = pickFromCollision(clientX, clientY);
      if (splat && mesh) {
        return distToCam(splat) <= distToCam(mesh) + 0.05 ? splat : mesh;
      }
      return splat ?? mesh;
    };

    const hideGhost = () => {
      previewSeq += 1;
      ghost.hidden = true;
    };

    const previewAt = (clientX, clientY) => {
      if (!placeMode) {
        hideGhost();
        return;
      }
      const seq = ++previewSeq;
      void pickSurface(clientX, clientY).then((position) => {
        if (seq !== previewSeq || !placeMode) return;
        if (!position) {
          ghost.hidden = true;
          return;
        }
        const camera = app.root.findComponents("camera")[0]?.entity?.camera;
        if (!camera) return;
        const screen = projectWorld(
          camera,
          position[0],
          position[1],
          position[2],
        );
        ghost.hidden = !screen.visible;
        if (screen.visible) {
          ghost.style.transform = `translate(${screen.x}px, ${screen.y}px) translate(-50%, -50%)`;
        }
      });
    };

    const commitAt = async (clientX, clientY) => {
      if (!placeMode) return null;
      placeMode = false;
      document.body.classList.remove("annotating");
      postParent("thymos-annotate-place", { active: false });
      hideGhost();
      const position = await pickSurface(clientX, clientY);
      if (!position) return null;
      const spec = {
        id: `ann-${Date.now()}`,
        position,
        text: "",
        image: "",
      };
      specs.push(spec);
      rebuildMarkers();
      if (!STATIC_PINS) open(spec.id);
      void persist();
      return spec;
    };

    try {
      const response = await fetch(ANNOTATIONS_URL, { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        specs = Array.isArray(data) ? data.filter(isAnnotationSpec) : [];
      }
    } catch {}
    rebuildMarkers();

    const syncOverlay = () => {
      const camera = app.root.findComponents("camera")[0]?.entity?.camera;
      if (!camera || overlay.hidden) return;
      frameSpace = cssSpace();
      fitOverlay(frameSpace.rect);
      for (const marker of markers) {
        const screen = projectWorld(
          camera,
          marker.spec.position[0],
          marker.spec.position[1],
          marker.spec.position[2],
        );
        const near = marker.spec.near;
        if (near && distToCam(marker.spec.position) > near) screen.visible = false;
        marker.pin.hidden = !screen.visible;
        if (screen.visible) {
          marker.pin.style.transform = `translate(${screen.x}px, ${screen.y}px) translate(-50%, -50%)`;
        }
      }
    };

    const tick = () => {
      syncOverlay();
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);

    const layer = {
      get specs() {
        return specs;
      },
      setPlaceMode: (active) => {
        placeMode = !!active && EDIT;
        document.body.classList.toggle("annotating", placeMode);
        if (placeMode) open(null);
        else hideGhost();
        postParent("thymos-annotate-place", { active: placeMode });
      },
      isPlaceMode: () => placeMode,
      /** `{ [id]: "free" | "busy" | "small" }` tints pins. Missing ids stay plain. */
      mark: (next) => {
        marks = next && typeof next === "object" ? next : {};
        for (const marker of markers) applyMark(marker);
      },
      /** `[{ id, text, position }]` extra pins the page owns, e.g. seats. */
      setExtras: (next) => {
        extras = Array.isArray(next)
          ? next
              .filter(
                (item) =>
                  item &&
                  typeof item.id === "string" &&
                  Array.isArray(item.position) &&
                  item.position.length === 3 &&
                  item.position.every((n) => Number.isFinite(n)),
              )
              .map((item) => ({
                id: item.id,
                text: typeof item.text === "string" ? item.text : "",
                image: "",
                position: item.position,
                near: Number.isFinite(item.near) && item.near > 0 ? item.near : 0,
                extra: true,
              }))
          : [];
        rebuildMarkers();
      },
      applyUpdate: (id, next) => {
        const spec = specs.find((item) => item.id === id);
        if (!spec) return;
        if (typeof next.text === "string") spec.text = next.text;
        if (typeof next.image === "string") spec.image = next.image;
        const marker = markers.find((item) => item.spec.id === id);
        if (marker?.card) fillCard(marker.card, spec);
        if (marker?.pin) {
          const title = pinLabel(spec);
          const label = marker.pin.querySelector("span");
          if (label) label.textContent = title;
          marker.pin.setAttribute("aria-label", title);
        }
        void persist();
      },
      /** Moves a pin in place. The page owns saving. */
      move: (id, position) => {
        if (!Array.isArray(position) || position.length !== 3) return;
        if (!position.every((n) => Number.isFinite(n))) return;
        const spec = allSpecs().find((item) => item.id === id);
        if (spec) spec.position = [...position];
      },
      remove: (id) => {
        const next = specs.filter((spec) => spec.id !== id);
        if (next.length === specs.length) return;
        specs = next;
        if (openId === id) openId = null;
        rebuildMarkers();
        postParent("thymos-annotate-open", { spec: null });
        void persist();
      },
      commitClick: async (x, y) => {
        const at = canvasPoint(x, y);
        return commitAt(at.clientX, at.clientY);
      },
      commitNorm: async (nx, ny) => {
        const at = canvasFromNorm(nx, ny);
        return commitAt(at.clientX, at.clientY);
      },
      previewNorm: (nx, ny) => {
        const at = canvasFromNorm(nx, ny);
        previewAt(at.clientX, at.clientY);
      },
      commitCenter: async () => {
        const canvas = app.graphicsDevice.canvas;
        const rect = canvas.getBoundingClientRect();
        return commitAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
      },
      openNear: (x, y, radius) => openNear(x, y, radius),
      openNearCenter: (radius = CENTER_HIT_R) => {
        const canvas = app.graphicsDevice.canvas;
        const rect = canvas.getBoundingClientRect();
        return openNear(rect.width / 2, rect.height / 2, radius);
      },
      open: (spec) => {
        if (!spec) {
          open(null);
          return;
        }
        if (typeof spec === "string") open(spec);
        else if (spec.id) open(spec.id);
      },
    };

    window.__thymosAnnotations = layer;
    try {
      app.renderNextFrame = true;
    } catch {}
    return layer;
  };
})();
