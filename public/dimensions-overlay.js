(() => {
  const WALL_OFFSET = 0;
  const TICK = 0.2;
  const DIMENSIONS_URL = "/dimensions.json";

  const formatMeters = (meters) =>
    `${meters.toFixed(2).replace(".", ",")} m`;

  const measuredMeters = (a, b) =>
    Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

  const inferKind = (a, b) => {
    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    const dz = Math.abs(b[2] - a[2]);
    return dy >= dx && dy >= dz ? "height" : "width";
  };

  const isDimensionSpec = (value) => {
    if (!value || typeof value !== "object") return false;
    return (
      typeof value.id === "string" &&
      (value.kind === "width" || value.kind === "height") &&
      Array.isArray(value.a) &&
      value.a.length === 3 &&
      value.a.every((n) => typeof n === "number") &&
      Array.isArray(value.b) &&
      value.b.length === 3 &&
      value.b.every((n) => typeof n === "number") &&
      typeof value.label === "string"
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

  const normalize3 = (x, y, z) => {
    const len = Math.hypot(x, y, z);
    if (len < 1e-8) return [0, 0, 1];
    return [x / len, y / len, z / len];
  };

  const wallNormal = (normal) => {
    const n = normalize3(normal[0], normal[1], normal[2]);
    if (Math.abs(n[1]) >= 0.72) return n;
    if (Math.abs(n[0]) >= Math.abs(n[2])) {
      return [n[0] < 0 ? -1 : 1, 0, 0];
    }
    return [0, 0, n[2] < 0 ? -1 : 1];
  };

  const snapWorldAxis = (a, b) => {
    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    const dz = Math.abs(b[2] - a[2]);
    if (dy >= dx && dy >= dz) return [a[0], b[1], a[2]];
    if (dx >= dz) return [b[0], a[1], a[2]];
    return [a[0], a[1], b[2]];
  };

  const measureNormal = (a, b, fallback) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    if (Math.abs(dy) >= Math.abs(dx) && Math.abs(dy) >= Math.abs(dz)) {
      return fallback ? wallNormal(fallback) : [0, 0, 1];
    }
    return wallNormal([dz, 0, -dx]);
  };

  const svgLine = (id) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("id", id);
    return line;
  };

  const resolveVec3 = (app) => {
    try {
      if (window.pc && window.pc.Vec3) return window.pc.Vec3;
    } catch {}
    try {
      const entity = app.root.findComponents("camera")[0]?.entity;
      if (entity && typeof entity.getPosition === "function") {
        return entity.getPosition().constructor;
      }
    } catch {}
    return null;
  };

  async function loadDimensionsLayer(app, url, inwardTarget, Vec3) {
    const tmpA = new Vec3();
    const tmpB = new Vec3();
    const tmpDir = new Vec3();
    const tmpNormal = new Vec3();
    const tmpTick = new Vec3();
    const tmpMid = new Vec3();
    const up = new Vec3(0, 1, 0);
    const right = new Vec3(1, 0, 0);

    const tupleToVec3 = (tuple, out) => out.set(tuple[0], tuple[1], tuple[2]);

    const inferNormal = (spec) => {
      if (spec.normal) {
        tmpNormal.set(spec.normal[0], spec.normal[1], spec.normal[2]);
        if (tmpNormal.lengthSq() > 1e-8) tmpNormal.normalize();
        else tmpNormal.set(0, 0, 1);
      } else {
        tupleToVec3(spec.a, tmpA);
        tupleToVec3(spec.b, tmpB);
        tmpDir.sub2(tmpB, tmpA);
        tmpNormal.cross(up, tmpDir);
        if (tmpNormal.lengthSq() < 1e-8) tmpNormal.set(0, 0, 1);
        else tmpNormal.normalize();
      }

      tmpMid.add2(tmpA, tmpB).mulScalar(0.5);
      tmpDir.sub2(inwardTarget, tmpMid);
      if (tmpDir.dot(tmpNormal) < 0) tmpNormal.mulScalar(-1);
      return tmpNormal;
    };

    const prepareMark = (spec) => {
      tupleToVec3(spec.a, tmpA);
      tupleToVec3(spec.b, tmpB);
      inferNormal(spec);
      tmpA.addScaled(tmpNormal, WALL_OFFSET);
      tmpB.addScaled(tmpNormal, WALL_OFFSET);
      tmpDir.sub2(tmpB, tmpA);
      const length = tmpDir.length();
      if (length < 1e-4) return null;
      tmpDir.mulScalar(1 / length);
      tmpTick.cross(tmpNormal, tmpDir);
      if (tmpTick.lengthSq() < 1e-8) tmpTick.cross(right, tmpDir);
      tmpTick.normalize();
      const a = new Vec3(tmpA.x, tmpA.y, tmpA.z);
      const b = new Vec3(tmpB.x, tmpB.y, tmpB.z);
      return {
        a,
        b,
        tickA0: a.clone().addScaled(tmpTick, -TICK / 2),
        tickA1: a.clone().addScaled(tmpTick, TICK / 2),
        tickB0: b.clone().addScaled(tmpTick, -TICK / 2),
        tickB1: b.clone().addScaled(tmpTick, TICK / 2),
        label: spec.label,
        labelPos: a.clone().add(b).mulScalar(0.5),
      };
    };

    const overlay = document.createElement("div");
    overlay.id = "dimension-overlay";
    overlay.innerHTML = "<svg></svg>";
    document.body.appendChild(overlay);
    const svg = overlay.querySelector("svg");

    const preview = svgLine("dim-preview");
    preview.classList.add("dimension-preview");
    preview.style.display = "none";
    svg.appendChild(preview);

    const pendingPin = document.createElement("div");
    pendingPin.className = "dimension-pending";
    pendingPin.hidden = true;
    overlay.appendChild(pendingPin);

    let specs = [];
    let drawings = [];
    let measureMode = false;
    let pendingHit = null;
    let previewWorld = null;
    const changeHandlers = new Set();

    const notify = () => {
      for (const handler of changeHandlers) handler();
      if (window.parent !== window) {
        window.parent.postMessage({ type: "thymos-measure-state", hasMeasurements: specs.length > 0 }, window.location.origin);
      }
    };

    const setVisible = (visible) => {
      overlay.hidden = !visible;
      app.renderNextFrame = true;
    };

    const clearDrawings = () => {
      for (const drawing of drawings) {
        drawing.span.remove();
        drawing.tickA.remove();
        drawing.tickB.remove();
        drawing.label.remove();
        drawing.handleA.remove();
        drawing.handleB.remove();
      }
      drawings = [];
    };

    let onHandlePointerDown = () => {};

    const makeHandle = (end) => {
      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "dimension-handle";
      handle.setAttribute(
        "aria-label",
        end === "a" ? "Liiguta alguspunkti" : "Liiguta lõpp-punkti",
      );
      return handle;
    };

    const rebuildDrawings = () => {
      clearDrawings();
      drawings = specs.flatMap((spec, index) => {
        const mark = prepareMark(spec);
        if (!mark) return [];
        const span = svgLine(`dim-span-${index}`);
        const tickA = svgLine(`dim-tick-a-${index}`);
        const tickB = svgLine(`dim-tick-b-${index}`);
        svg.append(span, tickA, tickB);
        const label = document.createElement("div");
        label.className = "dimension-label";
        label.textContent = mark.label;
        overlay.appendChild(label);
        const handleA = makeHandle("a");
        const handleB = makeHandle("b");
        overlay.append(handleA, handleB);
        const drawing = { spec, mark, span, tickA, tickB, label, handleA, handleB };
        handleA.addEventListener("pointerdown", (event) => {
          onHandlePointerDown(drawing, "a", event);
        });
        handleB.addEventListener("pointerdown", (event) => {
          onHandlePointerDown(drawing, "b", event);
        });
        return [drawing];
      });
      svg.appendChild(preview);
      overlay.appendChild(pendingPin);
    };

    try {
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        specs = Array.isArray(data) ? data.filter(isDimensionSpec) : [];
      }
    } catch {}

    rebuildDrawings();

    const cameraEntity = app.root.findComponents("camera")[0]?.entity;
    const SsVec3 = cameraEntity
      ? cameraEntity.getPosition().constructor
      : Vec3;
    const worldScratch = new SsVec3();
    const screenScratch = new SsVec3();
    const farScratch = new SsVec3();
    const localA = new SsVec3();
    const localB = new SsVec3();
    const viewScratch = new SsVec3();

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

    let frameSpace = null;

    const projectWorld = (camera, world, near) => {
      worldScratch.set(world.x, world.y, world.z);
      let inFront = true;
      const view = camera.viewMatrix;
      if (view?.transformPoint) {
        view.transformPoint(worldScratch, viewScratch);
        // PlayCanvas camera looks down -Z. Behind the camera, worldToScreen
        // mirrors x/y and the line jumps across the frame.
        inFront = viewScratch.z < -near;
      }
      camera.worldToScreen(worldScratch, screenScratch);
      const { rect, srcW, srcH } = frameSpace || cssSpace();
      const x = (screenScratch.x / srcW) * rect.width;
      const y = (screenScratch.y / srcH) * rect.height;
      return {
        x,
        y,
        visible: inFront && Number.isFinite(x) && Number.isFinite(y),
      };
    };

    const clipWorldSegment = (a, b, camera, near) => {
      const view = camera.viewMatrix;
      if (!view?.transformPoint) return { a, b, ok: true };
      try {
        worldScratch.set(a.x, a.y, a.z);
        view.transformPoint(worldScratch, localA);
        worldScratch.set(b.x, b.y, b.z);
        view.transformPoint(worldScratch, localB);
        // Sit the clip slightly in front of the near plane so the
        // projected end stays a real on-screen point, not a mirror.
        const plane = -(near + 0.02);
        const aIn = localA.z < plane;
        const bIn = localB.z < plane;
        if (!aIn && !bIn) return { ok: false };
        if (aIn && bIn) return { a, b, ok: true };
        const dz = localB.z - localA.z;
        const t = Math.min(
          1,
          Math.max(0, Math.abs(dz) < 1e-8 ? 0 : (plane - localA.z) / dz),
        );
        const hit = {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
        };
        return aIn ? { a, b: hit, ok: true } : { a: hit, b, ok: true };
      } catch {
        return { a, b, ok: true };
      }
    };

    const clipToRect = (x1, y1, x2, y2, minX, minY, maxX, maxY) => {
      let t0 = 0;
      let t1 = 1;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const clip = (p, q) => {
        if (Math.abs(p) < 1e-8) return q >= 0;
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
        return true;
      };
      if (!clip(-dx, x1 - minX)) return null;
      if (!clip(dx, maxX - x1)) return null;
      if (!clip(-dy, y1 - minY)) return null;
      if (!clip(dy, maxY - y1)) return null;
      return {
        x1: x1 + dx * t0,
        y1: y1 + dy * t0,
        x2: x1 + dx * t1,
        y2: y1 + dy * t1,
      };
    };

    const placeLine = (line, from, to) => {
      const on = !!(from && to && from.visible !== false && to.visible !== false);
      line.style.display = on ? "block" : "none";
      if (on) {
        line.setAttribute("x1", String(from.x));
        line.setAttribute("y1", String(from.y));
        line.setAttribute("x2", String(to.x));
        line.setAttribute("y2", String(to.y));
      }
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

    const queryCollisionHit = (ray) => {
      const collision = getCollision();
      if (!collision?.queryRay) return null;
      let ox = ray.origin[0] + ray.dir[0] * 0.12;
      let oy = ray.origin[1] + ray.dir[1] * 0.12;
      let oz = ray.origin[2] + ray.dir[2] * 0.12;
      if (collision.isFreeAt && !collision.isFreeAt(ox, oy, oz)) {
        for (let t = 0.16; t <= 1.6; t += 0.04) {
          const x = ray.origin[0] + ray.dir[0] * t;
          const y = ray.origin[1] + ray.dir[1] * t;
          const z = ray.origin[2] + ray.dir[2] * t;
          if (collision.isFreeAt(x, y, z)) {
            ox = x;
            oy = y;
            oz = z;
            break;
          }
        }
      }
      return collision.queryRay(
        ox,
        oy,
        oz,
        ray.dir[0],
        ray.dir[1],
        ray.dir[2],
        ray.farClip,
      );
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
      return {
        point: [picked.position.x, picked.position.y, picked.position.z],
        normal: wallNormal([
          picked.normal.x,
          picked.normal.y,
          picked.normal.z,
        ]),
      };
    };

    const pickFromCollision = (ray) => {
      const collision = getCollision();
      const hit = queryCollisionHit(ray);
      if (!hit || !Number.isFinite(hit.x)) return null;
      const dist = Math.hypot(
        hit.x - ray.origin[0],
        hit.y - ray.origin[1],
        hit.z - ray.origin[2],
      );
      if (dist <= 0.15) return null;
      const sn = collision?.querySurfaceNormal?.(
        hit.x,
        hit.y,
        hit.z,
        ray.dir[0],
        ray.dir[1],
        ray.dir[2],
      );
      return {
        point: [
          hit.x - ray.dir[0] * 0.02,
          hit.y - ray.dir[1] * 0.02,
          hit.z - ray.dir[2] * 0.02,
        ],
        normal: wallNormal(sn ? [sn.nx, sn.ny, sn.nz] : [0, 0, 1]),
      };
    };

    const pickSurface = async (clientX, clientY) => {
      const ray = rayFromPointer(clientX, clientY);
      if (!ray) return null;
      return (await pickSplatSurface(clientX, clientY)) ?? pickFromCollision(ray);
    };

    let axisSnap = false;
    let previewSeq = 0;

    window.addEventListener("keydown", (event) => {
      if (event.key === "Shift") axisSnap = true;
    });
    window.addEventListener("keyup", (event) => {
      if (event.key === "Shift") axisSnap = false;
    });

    const applySnap = (anchor, point) =>
      axisSnap ? snapWorldAxis(anchor, point) : point;

    const resolvePoint = async (clientX, clientY) => {
      const hit = await pickSurface(clientX, clientY);
      if (!hit) return null;
      if (pendingHit) return applySnap(pendingHit.point, hit.point);
      return hit.point;
    };

    const addFromClicks = (a, b) => {
      const meters = measuredMeters(a, b);
      if (meters < 1e-4) return null;
      const spec = {
        id: `dim-${Date.now()}`,
        kind: inferKind(a, b),
        a,
        b,
        label: formatMeters(meters),
        normal: measureNormal(a, b, pendingHit?.normal),
      };
      specs = [...specs, spec];
      rebuildDrawings();
      notify();
      return spec;
    };

    const setMeasureMode = (active) => {
      measureMode = active;
      if (!active) {
        pendingHit = null;
        previewWorld = null;
        preview.style.display = "none";
      } else {
        overlay.hidden = false;
      }
      notify();
    };

    const clearPending = () => {
      pendingHit = null;
      previewWorld = null;
      preview.style.display = "none";
      notify();
    };

    const clearMeasurements = () => {
      specs = [];
      rebuildDrawings();
      clearPending();
      pendingPin.hidden = true;
    };

    const previewAt = () => {};

    const rewriteSpec = (spec, a, b, hitNormal) => {
      spec.a = a;
      spec.b = b;
      spec.kind = inferKind(a, b);
      spec.label = formatMeters(measuredMeters(a, b));
      spec.normal = measureNormal(a, b, hitNormal);
    };

    onHandlePointerDown = (drawing, end, event) => {
      if (measureMode || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      drawing[end === "a" ? "handleA" : "handleB"].classList.add("dragging");

      const move = (moveEvent) => {
        void pickSurface(moveEvent.clientX, moveEvent.clientY).then((hit) => {
          if (!hit) return;
          const other = end === "a" ? drawing.spec.b : drawing.spec.a;
          const point = applySnap(other, hit.point);
          rewriteSpec(
            drawing.spec,
            end === "a" ? point : drawing.spec.a,
            end === "b" ? point : drawing.spec.b,
            hit.normal,
          );
          const next = prepareMark(drawing.spec);
          if (next) {
            drawing.mark = next;
            drawing.label.textContent = next.label;
          }
          notify();
        });
      };

      const up = () => {
        drawing.handleA.classList.remove("dragging");
        drawing.handleB.classList.remove("dragging");
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };

      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };

    const commitClick = async (clientX, clientY) => {
      if (specs.length && !pendingHit) {
        specs = [];
        rebuildDrawings();
      }

      if (!pendingHit) {
        const surface = await pickSurface(clientX, clientY);
        if (!surface) {
          notify();
          return null;
        }
        pendingHit = surface;
        previewWorld = null;
        notify();
        return "a";
      }

      const b = await resolvePoint(clientX, clientY);
      if (!b) return null;
      const spec = addFromClicks(pendingHit.point, b);
      if (!spec) return null;
      pendingHit = { point: b, normal: spec.normal };
      previewWorld = null;
      notify();
      return "done";
    };

    const commitCenter = () => {
      const canvas = app.graphicsDevice.canvas;
      const rect = canvas.getBoundingClientRect();
      return commitClick(rect.left + rect.width / 2, rect.top + rect.height / 2);
    };

    const syncOverlay = () => {
      const camera = app.root.findComponents("camera")[0]?.entity?.camera;
      if (!camera || overlay.hidden) return;

      frameSpace = cssSpace();
      const { rect } = frameSpace;
      fitOverlay(rect);
      svg.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
      svg.setAttribute("width", String(rect.width));
      svg.setAttribute("height", String(rect.height));
      const near = Math.max(camera.nearClip || 0.08, 0.08);

      const hideDrawing = (drawing) => {
        placeLine(drawing.span, null, null);
        placeLine(drawing.tickA, null, null);
        placeLine(drawing.tickB, null, null);
        drawing.label.hidden = true;
        drawing.handleA.hidden = true;
        drawing.handleB.hidden = true;
      };

      for (const drawing of drawings) {
        const clipped = clipWorldSegment(
          drawing.mark.a,
          drawing.mark.b,
          camera,
          near,
        );
        const a = projectWorld(
          camera,
          clipped.ok ? clipped.a : drawing.mark.a,
          near,
        );
        const b = projectWorld(
          camera,
          clipped.ok ? clipped.b : drawing.mark.b,
          near,
        );
        if (!clipped.ok || !a.visible || !b.visible) {
          hideDrawing(drawing);
          continue;
        }

        const vis = clipToRect(a.x, a.y, b.x, b.y, 0, 0, rect.width, rect.height);
        if (!vis) {
          placeLine(drawing.span, null, null);
          drawing.label.hidden = true;
        } else {
          placeLine(drawing.span, { x: vis.x1, y: vis.y1 }, { x: vis.x2, y: vis.y2 });
          const pad = 36;
          const onLine =
            clipToRect(
              vis.x1,
              vis.y1,
              vis.x2,
              vis.y2,
              pad,
              pad,
              rect.width - pad,
              rect.height - pad,
            ) || vis;
          drawing.label.hidden = false;
          const mx = (onLine.x1 + onLine.x2) / 2;
          const my = (onLine.y1 + onLine.y2) / 2;
          const above = my > 36;
          drawing.label.style.transform = above
            ? `translate(${mx}px, ${my}px) translate(-50%, calc(-100% - 8px))`
            : `translate(${mx}px, ${my}px) translate(-50%, 8px)`;
        }

        const rawA = projectWorld(camera, drawing.mark.a, near);
        const rawB = projectWorld(camera, drawing.mark.b, near);
        const tickA0 = projectWorld(camera, drawing.mark.tickA0, near);
        const tickA1 = projectWorld(camera, drawing.mark.tickA1, near);
        const tickB0 = projectWorld(camera, drawing.mark.tickB0, near);
        const tickB1 = projectWorld(camera, drawing.mark.tickB1, near);
        if (rawA.visible && tickA0.visible && tickA1.visible) {
          placeLine(drawing.tickA, tickA0, tickA1);
        } else {
          placeLine(drawing.tickA, null, null);
        }
        if (rawB.visible && tickB0.visible && tickB1.visible) {
          placeLine(drawing.tickB, tickB0, tickB1);
        } else {
          placeLine(drawing.tickB, null, null);
        }

        const placeHandle = (handle, at) => {
          handle.hidden = !at.visible;
          if (at.visible) {
            handle.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
          }
        };
        placeHandle(drawing.handleA, rawA);
        placeHandle(drawing.handleB, rawB);
      }

      preview.style.display = "none";
      if (measureMode && pendingHit) {
        const at = projectWorld(
          camera,
          tmpA.set(pendingHit.point[0], pendingHit.point[1], pendingHit.point[2]),
          near,
        );
        pendingPin.hidden = !at.visible;
        if (at.visible) {
          pendingPin.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
        }
      } else {
        pendingPin.hidden = true;
      }
    };

    const tick = () => {
      syncOverlay();
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);

    return {
      root: null,
      get specs() {
        return specs;
      },
      setVisible,
      setMeasureMode,
      isMeasureMode: () => measureMode,
      getPendingPoint: () => pendingHit?.point ?? null,
      clearPending,
      clearMeasurements,
      previewAt,
      commitClick,
      commitCenter,
      isAxisSnap: () => axisSnap,
      addFromClicks,
    };
  }

  function bindMeasureTools(layer) {
    const embedded = window.parent !== window;
    const hit = document.createElement("div");
    hit.id = "measure-hit";
    document.body.appendChild(hit);

    window.addEventListener("keydown", (event) => {
      if (event.code === "KeyC" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
          !event.target?.closest?.("input, textarea, select, [contenteditable]")) {
        layer.clearMeasurements();
      }
      if (event.key === "Escape" && layer.isMeasureMode()) {
        layer.clearPending();
      }
    });

    if (embedded) return;

    hit.addEventListener("pointermove", (event) => {
      if (!layer.isMeasureMode()) return;
      layer.previewAt(event.clientX, event.clientY);
    });

    hit.addEventListener("pointerdown", (event) => {
      if (!layer.isMeasureMode() || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      void layer.commitClick(event.clientX, event.clientY);
    });
  }

  window.__thymosAttachDimensions = async (viewer) => {
    if (window.__thymosDimensions) return window.__thymosDimensions;
    const app = viewer?.global?.app;
    if (!app) return null;
    const Vec3 = resolveVec3(app);
    if (!Vec3) return null;

    const inwardTarget = new Vec3(0, 1.4, 0);
    try {
      const pose = viewer.global?.camera;
      if (pose && typeof pose.getPosition === "function") {
        const p = pose.getPosition();
        inwardTarget.set(p.x, p.y, p.z);
      }
    } catch {}

    const layer = await loadDimensionsLayer(
      app,
      DIMENSIONS_URL,
      inwardTarget,
      Vec3,
    );
    layer.setVisible(true);
    layer.setMeasureMode(true);
    document.body.classList.add("measuring");
    document.documentElement.classList.add("thymos-measure");
    bindMeasureTools(layer);
    window.__thymosDimensions = layer;
    try {
      app.renderNextFrame = true;
    } catch {}
    return layer;
  };
})();
