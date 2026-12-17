/**
 * Restaurant seat authoring (`/restaurant?edit=1`). Temporary: the page keeps
 * the seats, this only picks, places and drags them along X / Y / Z.
 */
(() => {
  const AXES = {
    x: { x: 1, y: 0, z: 0 },
    y: { x: 0, y: 1, z: 0 },
    z: { x: 0, y: 0, z: 1 },
  };
  const COLORS = {
    x: [0.95, 0.28, 0.22],
    y: [0.25, 0.55, 1],
    z: [0.2, 0.82, 0.35],
  };
  const PICK_PX = 26;

  let app = null;
  let seats = [];
  let selectedId = null;
  let placing = false;
  let hidden = false;
  let gizmo = null;
  let drag = null;
  let ink = null;

  const viewer = () => window.__ssv || window.__thymosViewer;
  const getApp = () => viewer()?.global?.app || null;
  const getCollision = () => viewer()?.inputController?.collision || null;
  const poke = () => {
    if (app) app.renderNextFrame = true;
  };

  const toHost = (data) => {
    try {
      window.parent.postMessage({ type: "thymos-seat-edit", ...data }, window.location.origin);
    } catch {}
  };

  const selected = () => seats.find((seat) => seat.id === selectedId) || null;

  const cameraBits = () => {
    const application = getApp();
    if (!application) return null;
    app = application;
    const entity = application.root.findComponents("camera")[0]?.entity;
    const camera = entity?.camera;
    const canvas = application.graphicsDevice?.canvas;
    if (!camera || !entity || !canvas) return null;
    return { entity, camera, canvas };
  };

  const rayFrom = (x, y) => {
    const bits = cameraBits();
    if (!bits) return null;
    const { entity, camera, canvas } = bits;
    const rect = canvas.getBoundingClientRect();
    const origin = entity.getPosition();
    const far = origin.clone();
    camera.screenToWorld(x - rect.left, y - rect.top, 1, far);
    const dx = far.x - origin.x;
    const dy = far.y - origin.y;
    const dz = far.z - origin.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-8) return null;
    return {
      ox: origin.x,
      oy: origin.y,
      oz: origin.z,
      dx: dx / len,
      dy: dy / len,
      dz: dz / len,
      far: camera.farClip,
    };
  };

  const rayHit = (x, y) => {
    const ray = rayFrom(x, y);
    const collision = getCollision();
    if (!ray || !collision?.queryRay) return null;
    const hit = collision.queryRay(
      ray.ox + ray.dx * 0.12,
      ray.oy + ray.dy * 0.12,
      ray.oz + ray.dz * 0.12,
      ray.dx,
      ray.dy,
      ray.dz,
      ray.far,
    );
    if (!hit || !Number.isFinite(hit.x)) return null;
    return [hit.x, hit.y, hit.z];
  };

  const toScreen = (point) => {
    const bits = cameraBits();
    if (!bits) return null;
    const { camera, canvas } = bits;
    const Vec3 = bits.entity.getPosition().constructor;
    const world = new Vec3(point[0], point[1], point[2]);
    const view = new Vec3();
    camera.viewMatrix?.transformPoint?.(world, view);
    if (view.z > -0.05) return null;
    const screen = new Vec3();
    camera.worldToScreen(world, screen);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, canvas.clientWidth || rect.width);
    const h = Math.max(1, canvas.clientHeight || rect.height);
    return {
      x: rect.left + (screen.x / w) * rect.width,
      y: rect.top + (screen.y / h) * rect.height,
    };
  };

  const pickSeat = (x, y) => {
    let best = null;
    let bestD = PICK_PX;
    for (const seat of seats) {
      const at = toScreen(seat.position);
      if (!at) continue;
      const d = Math.hypot(at.x - x, at.y - y);
      if (d < bestD) {
        bestD = d;
        best = seat;
      }
    }
    return best;
  };

  const donorMaterial = () => {
    if (ink?.clone) return ink;
    if (!app) return null;
    for (const render of app.root.findComponents("render") || []) {
      if ((render.entity?.name || "").startsWith("seat-gizmo")) continue;
      for (const mi of render.meshInstances || []) {
        if (mi.material?.clone) {
          ink = mi.material;
          return ink;
        }
      }
    }
    return null;
  };

  const colorize = (entity, [r, g, b]) => {
    const donor = donorMaterial();
    for (const render of entity.findComponents("render") || []) {
      for (const mi of render.meshInstances || []) {
        const base = donor || mi.material;
        if (!base?.clone) continue;
        const mat = base.clone();
        mat.diffuse?.set(r, g, b);
        mat.emissive?.set(r, g, b);
        if (typeof mat.emissiveIntensity === "number") mat.emissiveIntensity = 1;
        mat.opacity = 1;
        if ("blendType" in mat) mat.blendType = 3;
        if ("depthTest" in mat) mat.depthTest = false;
        if ("depthWrite" in mat) mat.depthWrite = true;
        if (typeof mat.metalness === "number") mat.metalness = 0;
        mat.update?.();
        mi.material = mat;
        mi.drawOrder = 20000;
      }
    }
  };

  const gizmoLayer = () => {
    if (!app?.scene?.layers) return null;
    let layer = app.scene.layers.getLayerByName("ThymosSeatGizmo");
    if (!layer) {
      const Layer = app.scene.layers.getLayerByName("World")?.constructor;
      if (!Layer) return null;
      layer = new Layer({
        name: "ThymosSeatGizmo",
        clearColorBuffer: false,
        clearDepthBuffer: true,
        opaqueSortMode: 0,
        transparentSortMode: 0,
      });
      app.scene.layers.push(layer);
    }
    const camera = app.root.findComponents("camera")[0];
    const ids = camera?.layers || [];
    if (camera && !ids.includes(layer.id)) camera.layers = [...ids, layer.id];
    return layer;
  };

  const ensureGizmo = () => {
    if (gizmo) return gizmo;
    if (!cameraBits()) return null;
    const Entity = app.root.constructor;
    const root = new Entity("seat-gizmo");
    root.enabled = false;
    app.root.addChild(root);
    const layer = gizmoLayer();
    const part = (parent, name, type) => {
      const node = new Entity(`seat-gizmo-${name}`);
      parent.addChild(node);
      node.addComponent("render", { type });
      if (layer) node.render.layers = [layer.id];
      return node;
    };
    const arrows = {};
    for (const axis of Object.keys(AXES)) {
      const pivot = new Entity(`seat-gizmo-${axis}`);
      root.addChild(pivot);
      const shaft = part(pivot, `${axis}-shaft`, "cylinder");
      const head = part(pivot, `${axis}-head`, "cone");
      colorize(shaft, COLORS[axis]);
      colorize(head, COLORS[axis]);
      arrows[axis] = { pivot, shaft, head };
    }
    const dot = part(root, "dot", "sphere");
    colorize(dot, [1, 1, 1]);
    gizmo = { root, arrows, dot, reach: 0.3, thick: 0.01 };
    return gizmo;
  };

  const aim = (pivot, dir) => {
    const up = pivot.getPosition().clone();
    up.set(0, 1, 0);
    const to = up.clone();
    to.set(dir.x, dir.y, dir.z);
    const rotation = pivot.getRotation().clone();
    rotation.setFromDirections(up, to);
    pivot.setRotation(rotation);
  };

  const layout = () => {
    const seat = selected();
    if (!seat || hidden || placing) {
      if (gizmo?.root.enabled) {
        gizmo.root.enabled = false;
        poke();
      }
      return;
    }
    const g = ensureGizmo();
    const bits = cameraBits();
    if (!g || !bits) return;
    const eye = bits.entity.getPosition();
    const [x, y, z] = seat.position;
    const dist = Math.hypot(eye.x - x, eye.y - y, eye.z - z);
    const length = Math.max(0.05, Math.min(0.8, dist * 0.14));
    const thick = length * 0.035;
    const headLen = length * 0.28;
    g.reach = length + headLen;
    g.thick = thick;
    for (const axis of Object.keys(AXES)) {
      const { pivot, shaft, head } = g.arrows[axis];
      pivot.setPosition(x, y, z);
      aim(pivot, AXES[axis]);
      shaft.setLocalScale(thick, length, thick);
      shaft.setLocalPosition(0, length * 0.5, 0);
      head.setLocalScale(thick * 2.6, headLen, thick * 2.6);
      head.setLocalPosition(0, length + headLen * 0.42, 0);
    }
    g.dot.setPosition(x, y, z);
    g.dot.setLocalScale(thick * 3.2, thick * 3.2, thick * 3.2);
    g.root.enabled = true;
    poke();
  };

  const axisT = (ray, anchor, dir) => {
    const b = ray.dx * dir.x + ray.dy * dir.y + ray.dz * dir.z;
    const wx = ray.ox - anchor.x;
    const wy = ray.oy - anchor.y;
    const wz = ray.oz - anchor.z;
    const d = ray.dx * wx + ray.dy * wy + ray.dz * wz;
    const e = dir.x * wx + dir.y * wy + dir.z * wz;
    const denom = 1 - b * b;
    if (Math.abs(denom) < 1e-5) return 0;
    return (e - b * d) / denom;
  };

  const pickAxis = (x, y) => {
    const seat = selected();
    if (!seat || !gizmo?.root.enabled) return null;
    const ray = rayFrom(x, y);
    if (!ray) return null;
    const anchor = { x: seat.position[0], y: seat.position[1], z: seat.position[2] };
    let best = null;
    let bestDist = Infinity;
    for (const axis of Object.keys(AXES)) {
      const dir = AXES[axis];
      const t = axisT(ray, anchor, dir);
      if (t < gizmo.reach * 0.2 || t > gizmo.reach * 1.05) continue;
      const px = anchor.x + dir.x * t;
      const py = anchor.y + dir.y * t;
      const pz = anchor.z + dir.z * t;
      const along = (px - ray.ox) * ray.dx + (py - ray.oy) * ray.dy + (pz - ray.oz) * ray.dz;
      if (along < 0.05) continue;
      const dist = Math.hypot(
        px - (ray.ox + ray.dx * along),
        py - (ray.oy + ray.dy * along),
        pz - (ray.oz + ray.dz * along),
      );
      const limit = Math.max(gizmo.thick * 4, along * 0.012);
      if (dist < limit && dist < bestDist) {
        bestDist = dist;
        best = axis;
      }
    }
    return best;
  };

  const beginDrag = (axis, x, y) => {
    const seat = selected();
    const ray = rayFrom(x, y);
    if (!seat || !ray) return;
    const anchor = { x: seat.position[0], y: seat.position[1], z: seat.position[2] };
    drag = {
      seat,
      dir: AXES[axis],
      anchor,
      start: [...seat.position],
      t0: axisT(ray, anchor, AXES[axis]),
    };
  };

  const dragTo = (x, y) => {
    const ray = rayFrom(x, y);
    if (!drag || !ray) return;
    const delta = Math.max(-3, Math.min(3, axisT(ray, drag.anchor, drag.dir) - drag.t0));
    const { start, dir } = drag;
    drag.seat.position = [
      start[0] + dir.x * delta,
      start[1] + dir.y * delta,
      start[2] + dir.z * delta,
    ];
    layout();
    toHost({ op: "move", id: drag.seat.id, position: drag.seat.position, done: false });
  };

  const endDrag = () => {
    if (!drag) return;
    toHost({ op: "move", id: drag.seat.id, position: drag.seat.position, done: true });
    drag = null;
  };

  const drop = (x, y) => {
    if (placing) {
      const point = rayHit(x, y);
      if (point) toHost({ op: "add", point });
      return;
    }
    const axis = pickAxis(x, y);
    if (axis) {
      beginDrag(axis, x, y);
      return;
    }
    const seat = pickSeat(x, y);
    toHost({ op: "select", id: seat ? seat.id : null });
  };

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data) return;
    if (data.type === "thymos-seat-gizmo") {
      if (!drag) seats = Array.isArray(data.seats) ? data.seats : [];
      selectedId = data.selected || null;
      placing = !!data.placing;
      hidden = !!data.hidden;
      layout();
      return;
    }
    if (data.type !== "thymos-prop") return;
    const x = Number(data.x);
    const y = Number(data.y);
    if (data.op === "drop") drop(x, y);
    else if (data.op === "move" && drag) dragTo(x, y);
    else if (data.op === "up") endDrag();
    else if (data.op === "remove" && selectedId && !drag) {
      toHost({ op: "remove", id: selectedId });
    }
  });

  const tick = () => {
    requestAnimationFrame(tick);
    if (selectedId && !hidden && !placing) layout();
  };
  requestAnimationFrame(tick);
})();
