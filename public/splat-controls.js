(() => {
  const EMBEDDED = window.parent !== window;
  const MEASURE_MODE = (() => {
    try {
      return new URLSearchParams(window.location.search).get("measure") === "1";
    } catch {
      return false;
    }
  })();
  const EDIT_MODE = (() => {
    try {
      return new URLSearchParams(window.location.search).get("edit") === "1";
    } catch {
      return false;
    }
  })();
  const PERF_MODE = (() => {
    try {
      return new URLSearchParams(window.location.search).get("perf");
    } catch {
      return null;
    }
  })();
  const PERF_AUTO = PERF_MODE === "auto";
  const PERF_ON = PERF_MODE === "on";
  const PERF_OFF = PERF_MODE === "off";

  // When embedded: host page owns scrolling via wheel forward.
  // Touch/pointer reach SuperSplat so host joystick + look work.
  // Desktop: no click - host spoofs pointer lock for mousemove look + WASD.
  // Start in walk/fly at the saved camera - orbit frames the bbox from
  // outside the splat.
  let inputEnabled = !EMBEDDED;
  let walkArmed = false;
  let walkBurst = 0;

  if (EMBEDDED) {
    try {
      document.documentElement.classList.add("thymos-embedded");
    } catch {}
  }

  // SuperSplat reads this in main() (async, after this script). Start sharp.
  // Performance mode is applied later on the live viewer. Never navigate:
  // a reload on a phone comes back, sees low FPS, and loads forever.
  try {
    localStorage.setItem("performanceMode", "false");
    localStorage.setItem("highQuality", "true");
  } catch {}

  let splatEvents = null;
  const joyHeld = { w: false, a: false, s: false, d: false, ptr: false };

  function hookSplatEvents() {
    try {
      const EH = window.pc && window.pc.EventHandler;
      if (!EH || !EH.prototype) return false;
      if (EH.prototype._thymosJoyHook) return true;
      const orig = EH.prototype.on;
      if (typeof orig !== "function") return false;
      EH.prototype._thymosJoyHook = true;
      EH.prototype.on = function (name, fn, scope) {
        if (name === "joystickInput") splatEvents = this;
        return orig.call(this, name, fn, scope);
      };
      return true;
    } catch {
      return false;
    }
  }

  (function waitPc() {
    if (hookSplatEvents()) return;
    window.setTimeout(waitPc, 50);
  })();

  function sendKey(code, down) {
    const key =
      code === "ShiftLeft" || code === "ShiftRight"
        ? "Shift"
        : code.slice(3).toLowerCase();
    try {
      window.dispatchEvent(
        new KeyboardEvent(down ? "keydown" : "keyup", {
          key,
          code,
          bubbles: true,
          cancelable: true,
        }),
      );
    } catch {}
  }

  function fireJoystick(x, y) {
    const nx = Math.max(-1, Math.min(1, Number(x) || 0));
    const ny = Math.max(-1, Math.min(1, Number(y) || 0));
    const moving = Math.abs(nx) > 0.02 || Math.abs(ny) > 0.02;

    try {
      if (splatEvents && typeof splatEvents.fire === "function") {
        splatEvents.fire("joystickInput", { x: nx, y: ny });
        return;
      }
    } catch {}

    const base = document.getElementById("joystickBase");
    if (base) {
      const cx = 70 + nx * 30;
      const cy = window.innerHeight - 140 + ny * 30;
      const fire = (type) => {
        withSilentPointerCapture(() => {
          base.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              pointerId: 99,
              pointerType: "touch",
              isPrimary: true,
              clientX: cx,
              clientY: cy,
            }),
          );
        });
      };
      if (moving && !joyHeld.ptr) {
        joyHeld.ptr = true;
        fire("pointerdown");
      } else if (moving) {
        fire("pointermove");
      } else if (joyHeld.ptr) {
        fire("pointerup");
        joyHeld.ptr = false;
      }
      return;
    }

    const dead = 0.28;
    const next = {
      w: ny < -dead,
      s: ny > dead,
      a: nx < -dead,
      d: nx > dead,
    };
    const map = { w: "KeyW", a: "KeyA", s: "KeyS", d: "KeyD" };
    for (const id of ["w", "a", "s", "d"]) {
      if (next[id] === joyHeld[id]) continue;
      joyHeld[id] = next[id];
      sendKey(map[id], next[id]);
    }
  }

  function setInputEnabled(next) {
    inputEnabled = next;
    try {
      window.__thymosInputEnabled = next;
    } catch {}
  }

  function isInputEnabled() {
    try {
      if (typeof window.__thymosInputEnabled === "boolean") {
        return window.__thymosInputEnabled;
      }
    } catch {}
    return inputEnabled;
  }

  let jumpFromTap = false;
  /** Seated: look only. Move keys, joystick and tap-jump are dropped. */
  let seatLock = false;
  let seatSavedCollision = null;
  let seatExitPending = false;

  /** A seat sits inside the chair's collision voxels; fly would push the eye out. */
  function setSeatCollision(on) {
    try {
      const viewer = getViewer();
      const manager = viewer?.cameraManager;
      if (!manager?.setCollision) return;
      if (!on) {
        const current = viewer.inputController?.collision;
        if (current) seatSavedCollision = current;
        manager.setCollision(null);
        return;
      }
      if (seatSavedCollision) {
        manager.setCollision(seatSavedCollision);
        seatSavedCollision = null;
      }
    } catch {}
  }

  function fireTouchJump() {
    if (seatLock) return;
    const eventInit = {
      key: " ",
      code: "Space",
      bubbles: true,
      cancelable: true,
    };
    jumpFromTap = true;
    window.dispatchEvent(new KeyboardEvent("keydown", eventInit));
    jumpFromTap = false;
    window.setTimeout(() => {
      jumpFromTap = true;
      window.dispatchEvent(new KeyboardEvent("keyup", eventInit));
      jumpFromTap = false;
    }, 80);
  }

  function releasePointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {}
    }
  }

  const MOVE_CODES = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ShiftLeft",
    "ShiftRight",
  ];

  const ARROW_TO_MOVE = {
    ArrowUp: "KeyW",
    ArrowDown: "KeyS",
    ArrowLeft: "KeyA",
    ArrowRight: "KeyD",
  };

  function haltMovement() {
    for (const code of MOVE_CODES) {
      const key =
        code === "ShiftLeft" || code === "ShiftRight"
          ? "Shift"
          : code.slice(3).toLowerCase();
      try {
        window.dispatchEvent(
          new KeyboardEvent("keyup", {
            key,
            code,
            bubbles: true,
            cancelable: true,
          }),
        );
      } catch {}
    }
  }

  function forwardWheelToHost(event) {
    try {
      window.parent.postMessage(
        {
          type: "thymos-wheel",
          deltaX: event.deltaX,
          deltaY: event.deltaY,
          deltaMode: event.deltaMode,
        },
        "*",
      );
    } catch {}
  }

  function isCanvasTarget(target) {
    return target instanceof HTMLCanvasElement;
  }

  function blockHostScrollConflicts() {
    const onWheel = (event) => {
      if (!EMBEDDED) return;

      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
      forwardWheelToHost(event);
    };

    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });

    // No click/drag on the splat for mouse - look is mousemove, move is WASD.
    // Touch still reaches the canvas so the native look stick / drag works.
    const blockCanvasPointer = (event) => {
      if (!EMBEDDED) return;
      if (!isCanvasTarget(event.target)) return;
      if (event.pointerType && event.pointerType !== "mouse") return;
      event.stopImmediatePropagation();
      if (event.cancelable) event.preventDefault();
    };

    for (const type of ["pointerdown", "pointerup", "click"]) {
      window.addEventListener(type, blockCanvasPointer, { capture: true });
    }

    for (const type of ["contextmenu", "dblclick"]) {
      window.addEventListener(
        type,
        (event) => {
          if (!EMBEDDED) return;
          event.stopPropagation();
          if (event.cancelable) event.preventDefault();
        },
        { capture: true },
      );
    }

    window.addEventListener(
      "keydown",
      (event) => {
        if (!EMBEDDED) return;
        if (event.metaKey || event.altKey || event.ctrlKey) return;

        if (event.key === "Escape") {
          try {
            window.parent.postMessage({ type: "thymos-esc" }, "*");
          } catch {}
          return;
        }

        if (event.code === "Space") {
          if (event.cancelable) event.preventDefault();
          if (isInputEnabled() || jumpFromTap) return;
          try {
            window.parent.postMessage(
              { type: "thymos-space" },
              "*",
            );
          } catch {}
          return;
        }

        const wasd = ARROW_TO_MOVE[event.code];
        if (!wasd) return;
        event.stopImmediatePropagation();
        if (event.cancelable) event.preventDefault();
        if (isInputEnabled()) {
          sendKey(wasd, true);
          return;
        }
        if (event.code !== "ArrowUp" && event.code !== "ArrowDown") return;
        try {
          window.parent.postMessage(
            {
              type: "thymos-arrow",
              code: event.code,
              repeat: event.repeat,
            },
            "*",
          );
        } catch {}
      },
      true,
    );

    window.addEventListener(
      "keyup",
      (event) => {
        if (!EMBEDDED) return;
        if (event.metaKey || event.altKey || event.ctrlKey) return;
        const wasd = ARROW_TO_MOVE[event.code];
        if (!wasd) return;
        if (!isInputEnabled()) return;
        event.stopImmediatePropagation();
        if (event.cancelable) event.preventDefault();
        sendKey(wasd, false);
      },
      true,
    );
  }

  function enableGamingControls() {
    try {
      localStorage.setItem("gamingControls", "true");
    } catch {}

    const check = document.getElementById("gamingControlsCheck");
    if (check instanceof HTMLInputElement && !check.checked) {
      check.click();
    }
  }

  const PERF_CHECK_IDS = [
    "performanceCheck",
    "performanceModeCheck",
    "highPerformanceCheck",
  ];

  let wantPerformance = false;
  let applyingQuality = false;
  let autoReadyAt = 0;
  let autoCooldownUntil = 0;
  let userHqUntil = 0;

  function prefersReducedMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  }

  function readSsePerf() {
    const check = document.querySelector(".sse-performanceModeCheck");
    if (!check) return null;
    if (check instanceof HTMLInputElement) return check.checked;
    const aria = check.getAttribute("aria-checked");
    if (aria === "true" || aria === "false") return aria === "true";
    return (
      check.classList.contains("active") ||
      check.classList.contains("sse-active")
    );
  }

  function readPerfDom() {
    const sse = readSsePerf();
    if (sse !== null) return sse;

    const modern = document.getElementById("performanceModeCheck");
    if (modern) return modern.classList.contains("active");

    for (const id of PERF_CHECK_IDS) {
      const el = document.getElementById(id);
      if (el instanceof HTMLInputElement) return el.checked;
      if (el && el.classList.contains("active")) return true;
    }

    const hq = document.getElementById("highQualityCheck");
    if (hq instanceof HTMLInputElement) return !hq.checked;
    if (hq) return !hq.classList.contains("active");

    return null;
  }

  function isPerformanceOn() {
    const dom = readPerfDom();
    if (dom !== null) return dom;
    return wantPerformance;
  }

  function viewerPerfState() {
    try {
      const state = window.__ssv && window.__ssv.global && window.__ssv.global.state;
      if (state && "performanceMode" in state) return state;
    } catch {}
    return null;
  }

  // Set the flag on the running viewer. Do not click the row and do not
  // change the URL - both restart the page on a phone.
  function setViewerPerformance(on) {
    const state = viewerPerfState();
    if (!state) return false;
    if (!!state.performanceMode !== on) state.performanceMode = on;
    return true;
  }

  function clickQualityControl(wantOn) {
    if (setViewerPerformance(wantOn)) return;
    const current = readPerfDom();
    // null: the control is not in the DOM yet. Clicking would toggle blind.
    if (current === null || current === wantOn) return;

    const sseRow =
      document.querySelector(".sse-performanceModeRow") ||
      document.querySelector(".sse-performanceModeCheck");
    if (sseRow) {
      sseRow.click();
      return;
    }

    const row = document.getElementById("performanceModeRow");
    if (row) {
      row.click();
      return;
    }

    const modern = document.getElementById("performanceModeCheck");
    if (modern && !(modern instanceof HTMLInputElement)) {
      modern.click();
      return;
    }

    for (const id of PERF_CHECK_IDS) {
      const check = document.getElementById(id);
      if (check instanceof HTMLInputElement && check.checked !== wantOn) {
        check.click();
      } else if (
        check &&
        !(check instanceof HTMLInputElement) &&
        check.classList.contains("active") !== wantOn
      ) {
        check.click();
      }
    }

    const hq = document.getElementById("highQualityCheck");
    if (hq instanceof HTMLInputElement && hq.checked === wantOn) {
      hq.click();
    } else if (hq && hq.classList.contains("active") === wantOn) {
      hq.click();
    }
  }

  function applyQualityMode() {
    if (applyingQuality) return;
    applyingQuality = true;
    try {
      localStorage.setItem("performanceMode", wantPerformance ? "true" : "false");
      localStorage.setItem("highQuality", wantPerformance ? "false" : "true");
    } catch {}
    try {
      clickQualityControl(wantPerformance);
    } finally {
      applyingQuality = false;
    }
    syncPerfToggle();
  }

  function postPerf(on, pinned) {
    if (!EMBEDDED || (!PERF_AUTO && !PERF_ON && !PERF_OFF)) return;
    try {
      window.parent.postMessage(
        {
          type: "thymos-perf",
          on: !!on,
          pinned: !!pinned,
          remember: true,
        },
        "*",
      );
    } catch {}
  }

  let pendingPerf = null;

  function setPerformanceMode(on, source) {
    if (!setViewerPerformance(!!on)) {
      pendingPerf = { on: !!on, source: source };
      return false;
    }
    pendingPerf = null;
    wantPerformance = !!on;
    if (source === "auto") {
      autoCooldownUntil = Date.now() + 8000;
    } else if (source === "user" && !on) {
      userHqUntil = Date.now() + 20000;
    }
    try {
      localStorage.setItem("performanceMode", wantPerformance ? "true" : "false");
      localStorage.setItem("highQuality", wantPerformance ? "false" : "true");
    } catch {}
    postPerf(wantPerformance, true);
    return true;
  }

  window.addEventListener("ssv-ready", () => {
    if (!pendingPerf) return;
    const job = pendingPerf;
    setPerformanceMode(job.on, job.source);
  });

  function ensurePerfToggle() {
    const btn = document.getElementById("thymos-perf-toggle");
    if (btn) btn.remove();
  }

  function syncPerfToggle() {
    ensurePerfToggle();
  }

  function readEngineFps() {
    try {
      const pc = window.pc;
      const app =
        window.app ||
        (pc &&
          pc.Application &&
          typeof pc.Application.getApplication === "function" &&
          pc.Application.getApplication()) ||
        (pc && pc.app);
      const fps = app && app.stats && app.stats.frame && app.stats.frame.fps;
      if (typeof fps === "number" && fps > 1 && fps < 250) return fps;
    } catch {}
    return null;
  }

  function startFpsWatch() {
    if (!PERF_AUTO) return;
    const reduce = prefersReducedMotion();
    const threshold = reduce ? 36 : 28;
    const holdMs = reduce ? 800 : 1500;
    let last = 0;
    let lowSince = 0;

    const tick = (now) => {
      requestAnimationFrame(tick);
      if (stillLoading()) {
        last = now;
        lowSince = 0;
        return;
      }
      if (!autoReadyAt) autoReadyAt = now;
      if (now - autoReadyAt < 200) {
        last = now;
        return;
      }

      const dt = last ? now - last : 16;
      last = now;
      if (dt <= 0 || dt > 250) {
        lowSince = 0;
        return;
      }

      const fps = readEngineFps() ?? 1000 / dt;

      if (wantPerformance || isPerformanceOn()) {
        lowSince = 0;
        return;
      }

      const t = Date.now();
      if (t < userHqUntil || t < autoCooldownUntil) {
        lowSince = 0;
        return;
      }

      if (fps < threshold) {
        if (!lowSince) lowSince = now;
        if (now - lowSince >= holdMs) {
          if (setPerformanceMode(true, "auto")) lowSince = 0;
        }
      } else {
        lowSince = 0;
      }
    };

    requestAnimationFrame(tick);
  }

  // SuperSplat joystick: double-tap within 300ms toggles 1d (vertical pill,
  // forward/back only) ↔ 2d (circle, full roam). Easy to hit by accident on
  // iPhone. Force 2d and swallow further double-taps.
  function isJoystickTarget(target) {
    const base = document.getElementById("joystickBase");
    return Boolean(
      base && target instanceof Node && (target === base || base.contains(target)),
    );
  }

  function withSilentPointerCapture(fn) {
    const proto = Element.prototype;
    const capture = proto.setPointerCapture;
    const release = proto.releasePointerCapture;
    proto.setPointerCapture = function () {};
    proto.releasePointerCapture = function () {};
    try {
      fn();
    } finally {
      proto.setPointerCapture = capture;
      proto.releasePointerCapture = release;
    }
  }

  let hostLookId = 0;

  function fireLookPointer(type, id, x, y) {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const cx = Math.max(0, Math.min(window.innerWidth, x));
    const cy = Math.max(0, Math.min(window.innerHeight, y));
    withSilentPointerCapture(() => {
      canvas.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          view: window,
          pointerId: id,
          pointerType: "touch",
          isPrimary: true,
          clientX: cx,
          clientY: cy,
          screenX: cx,
          screenY: cy,
        }),
      );
    });
  }

  function applyHostLookTouch(phase, id, x, y) {
    if (!walkArmed) enterWalk();
    if (phase === "start") {
      if (hostLookId) fireLookPointer("pointerup", hostLookId, x, y);
      hostLookId = id;
      fireLookPointer("pointerdown", id, x, y);
      return;
    }
    if (!hostLookId || id !== hostLookId) return;
    if (phase === "end") {
      fireLookPointer("pointerup", id, x, y);
      hostLookId = 0;
      return;
    }
    fireLookPointer("pointermove", id, x, y);
  }

  function flipJoystickTo2d(base) {
    const x = 70;
    const y = window.innerHeight - 140;
    const fire = (type) => {
      base.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    };
    withSilentPointerCapture(() => {
      fire("pointerdown");
      fire("pointerup");
      fire("pointerdown");
      fire("pointerup");
    });
  }

  let joystickFlipAttempts = 0;

  function lockJoystickTo2d() {
    const base = document.getElementById("joystickBase");
    if (!base || base.classList.contains("hidden")) return;
    if (getComputedStyle(base).display === "none") return;
    if (base.classList.contains("mode-2d")) return;
    if (joystickFlipAttempts > 8) return;
    joystickFlipAttempts += 1;
    flipJoystickTo2d(base);
  }

  function guardJoystickDoubleTap() {
    let lastTap = 0;
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!isJoystickTarget(event.target)) return;
        const now = Date.now();
        if (now - lastTap < 300) {
          const base = document.getElementById("joystickBase");
          if (base && base.classList.contains("mode-2d")) {
            event.stopImmediatePropagation();
          }
          lastTap = 0;
          return;
        }
        lastTap = now;
      },
      true,
    );
  }

  function loaderTextPct() {
    const el =
      document.getElementById("loadingText") ||
      document.querySelector(".sse-loadingText");
    const text = (el && el.textContent ? el.textContent : "").trim();
    const match = text.match(/(\d{1,3})\s*%/);
    if (!match) return null;
    const n = Number(match[1]);
    if (!Number.isFinite(n)) return null;
    return Math.min(100, Math.max(0, n));
  }

  function stillLoading() {
    // The host hides #loadingWrap with opacity, so the "hidden" class
    // often never arrives. 100% in the loader text is the file, done.
    if (loaderTextPct() === 100) return false;
    const legacy = document.getElementById("loadingWrap");
    if (legacy) return !legacy.classList.contains("hidden");
    const wrap = document.querySelector(".sse-loadingWrap");
    if (!wrap) return false;
    return !(
      wrap.hidden ||
      wrap.classList.contains("hidden") ||
      wrap.classList.contains("sse-hidden")
    );
  }

  function clickIfPresent(id) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("hidden")) return false;
    el.click();
    return true;
  }

  function killCinematic() {
    clickIfPresent("pause");
  }

  function fpsIsActive() {
    const fps = document.getElementById("fpsCamera");
    return Boolean(fps && fps.classList.contains("active"));
  }

  function flyIsActive() {
    const fly = document.getElementById("flyCamera");
    return Boolean(fly && fly.classList.contains("active"));
  }

  function stateMode() {
    try {
      return getViewer()?.global?.state?.cameraMode || null;
    } catch {
      return null;
    }
  }

  function moveModeActive() {
    if (fpsIsActive() || flyIsActive()) return true;
    const mode = stateMode();
    return mode === "walk" || mode === "fly";
  }

  /** The /ss viewer has no camera buttons, so a scene with an animation stays in anim. */
  function forceWalkState() {
    try {
      const state = getViewer()?.global?.state;
      if (!state || stillLoading()) return false;
      if (state.cameraMode !== "walk" && state.cameraMode !== "fly") {
        state.cameraMode = "walk";
      }
      return true;
    } catch {
      return false;
    }
  }

  let hostTouch = null;

  function isTouchLike() {
    try {
      if (window.matchMedia("(pointer: coarse)").matches) return true;
      if (window.matchMedia("(hover: none)").matches) return true;
    } catch {}
    return "ontouchstart" in window;
  }

  function wantsTouchChrome() {
    if (hostTouch === true) return true;
    if (hostTouch === false) return false;
    try {
      if (document.documentElement.classList.contains("thymos-touch")) {
        return true;
      }
    } catch {}
    try {
      if (window.matchMedia("(max-width: 720px)").matches) return true;
    } catch {}
    return isTouchLike();
  }

  function applyTouchChrome(on) {
    try {
      document.documentElement.classList.toggle("thymos-touch", !!on);
    } catch {}
    keepJoystickReady();
  }

  function syncTouchChrome() {
    applyTouchChrome(wantsTouchChrome());
  }

  // SuperSplat only unhides the stick in fly/walk + touch. Inspect still
  // needs it so the first drag can hand off to walk.
  function keepJoystickReady() {
    if (!wantsTouchChrome()) return;
    const base = document.getElementById("joystickBase");
    if (!base) return;
    // Visibility is CSS (#joystickBase.hidden { display:block }). Do not
    // toggle .hidden here - SuperSplat would put it back and the observer
    // would loop until the tab freezes.
    if (!base.classList.contains("mode-2d")) base.classList.add("mode-2d");
  }

  function wantsWalk() {
    return walkArmed;
  }

  function forceInspectMode() {
    if (walkArmed) return false;
    if (stillLoading()) return false;

    enableGamingControls();
    killCinematic();
    keepJoystickReady();

    const orbit = document.getElementById("orbitCamera");
    if (!orbit) return false;
    if (!orbit.classList.contains("active")) orbit.click();
    return orbit.classList.contains("active");
  }

  function enterWalk() {
    walkArmed = true;
    forceWalkModeHard();
    return true;
  }

  // SuperSplat's joystick only moves the camera in fly/walk. Inspect (orbit)
  // updates the thumb but ignores the input. FPS is a toggle and no-ops when
  // walk isn't allowed - fall through to fly so the stick always walks.
  function forceWalkMode() {
    if (EMBEDDED && !wantsWalk()) return false;

    enableGamingControls();
    killCinematic();

    if (moveModeActive()) {
      if (EMBEDDED && !isInputEnabled()) releasePointerLock();
      return true;
    }

    const fps = document.getElementById("fpsCamera");
    if (fps && !fps.classList.contains("active")) fps.click();
    if (fpsIsActive()) {
      if (EMBEDDED && !isInputEnabled()) releasePointerLock();
      return true;
    }

    const fly = document.getElementById("flyCamera");
    if (fly && !fly.classList.contains("active")) fly.click();
    if (!fps && !fly) forceWalkState();

    if (EMBEDDED && !isInputEnabled()) releasePointerLock();
    return moveModeActive();
  }

  function forceWalkModeHard() {
    if (walkBurst) {
      clearInterval(walkBurst);
      walkBurst = 0;
    }

    forceWalkMode();
    let n = 0;
    walkBurst = window.setInterval(() => {
      if (EMBEDDED && !wantsWalk()) {
        clearInterval(walkBurst);
        walkBurst = 0;
        return;
      }
      if (forceWalkMode() && moveModeActive()) {
        clearInterval(walkBurst);
        walkBurst = 0;
        return;
      }
      if (++n > 24) {
        clearInterval(walkBurst);
        walkBurst = 0;
      }
    }, 50);
  }

  function getPlayCanvasApp() {
    try {
      const pc = window.pc;
      if (pc) {
        if (
          pc.Application &&
          typeof pc.Application.getApplication === "function"
        ) {
          return pc.Application.getApplication();
        }
        if (pc.app) return pc.app;
      }
    } catch {}
    try {
      const app = getViewer()?.cameraFrame?.app;
      if (app) return app;
    } catch {}
    return null;
  }

  function getPlayCanvasCameras(app) {
    try {
      if (app && app.root && typeof app.root.findComponents === "function") {
        return app.root.findComponents("camera") || [];
      }
    } catch {}
    return [];
  }

  function notifySettled() {
    try {
      if (window.__thymosSettled) return;
      window.__thymosSettled = true;
    } catch {}
    try {
      window.parent.postMessage(
        { type: "thymos-settled" },
        "*",
      );
    } catch {}
  }

  function whenFirstFrame(cb) {
    let n = 0;
    const tick = () => {
      try {
        if (window.__thymosFirstFrame) {
          cb();
          return;
        }
      } catch {}
      if (++n > 40) {
        cb();
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  }

  function revealWhenReady() {
    if (window.__thymosFirstFrame) {
      notifySettled();
      return;
    }

    // Loader text hits 100% when the file bytes are in. The host cover stays
    // until a frame has painted, so click-to-start does not open a blank canvas.
    const poll = window.setInterval(() => {
      if (!window.__thymosFirstFrame) return;
      window.clearInterval(poll);
      notifySettled();
    }, 100);
    window.setTimeout(() => {
      window.clearInterval(poll);
      notifySettled();
    }, 20000);
  }

  function horizontalFovFromVertical(vFovDeg, aspect) {
    const v = (Number(vFovDeg) * Math.PI) / 180;
    return (
      ((2 * Math.atan(Math.tan(v / 2) * Math.max(0.2, aspect))) * 180) /
      Math.PI
    );
  }

  function captureCameraBase(cam) {
    if (cam._thymosBase) return cam._thymosBase;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const hFov = cam.horizontalFov
      ? cam.fov
      : horizontalFovFromVertical(cam.fov, aspect);
    cam._thymosBase = {
      fov: cam.fov,
      horizontalFov: !!cam.horizontalFov,
      hFov,
    };
    return cam._thymosBase;
  }

  function resizePlayCanvas() {
    try {
      window.dispatchEvent(new Event("resize"));
    } catch {}
    const app = getPlayCanvasApp();
    try {
      if (app && typeof app.resizeCanvas === "function") app.resizeCanvas();
    } catch {}
  }

  let zoomStep = 0;
  let fullscreenView = false;
  const ZOOM_MAG = [1, 3, 6];

  function zoomedFov(rest) {
    const mag = ZOOM_MAG[zoomStep] || 1;
    if (!(mag > 1) || typeof rest !== "number") return rest;
    const half = (rest * Math.PI) / 360;
    const fov = (Math.atan(Math.tan(half) / mag) * 360) / Math.PI;
    return Math.max(14, fov);
  }

  function bindPoseZoom(target) {
    if (!target || target._thymosPoseZoom || typeof target.fov !== "number") return;
    target._thymosPoseZoom = true;
    let rest = target.fov;
    Object.defineProperty(target, "fov", {
      configurable: true,
      enumerable: true,
      get() {
        return zoomedFov(rest);
      },
      set(v) {
        if (typeof v === "number" && Number.isFinite(v)) rest = v;
      },
    });
  }

  function hookPoseZoom() {
    const pose = getViewer()?.cameraManager?.camera;
    if (!pose || pose._thymosZoomHook || typeof pose.copy !== "function") return;
    pose._thymosZoomHook = true;
    const origCopy = pose.copy;
    pose.copy = function (other) {
      bindPoseZoom(other);
      return origCopy.call(this, other);
    };
    if (typeof pose.lerp === "function") {
      const origLerp = pose.lerp;
      pose.lerp = function (from, to, t) {
        bindPoseZoom(to);
        return origLerp.call(this, from, to, t);
      };
    }
  }

  function applyCameraZoom() {
    hookPoseZoom();
    const app = getPlayCanvasApp();
    const cams = getPlayCanvasCameras(app);
    for (const cam of cams) {
      if (typeof cam.fov !== "number") continue;
      const base = captureCameraBase(cam);
      const rest = fullscreenView ? Math.min(100, base.hFov + 8) : base.fov;
      cam.horizontalFov = fullscreenView ? true : base.horizontalFov;
      cam.fov = zoomedFov(rest);
    }
    try {
      const frameApp = getViewer()?.global?.app || app;
      if (frameApp) frameApp.renderNextFrame = true;
    } catch {}
  }

  function stepZoom(dir, wrap) {
    const d = Number(dir) < 0 ? -1 : 1;
    const next = zoomStep + d;
    zoomStep = wrap ? (next + 3) % 3 : Math.max(0, Math.min(2, next));
    applyCameraZoom();
  }

  function syncFullscreenView(full) {
    fullscreenView = !!full;
    resizePlayCanvas();
    applyCameraZoom();
  }

  const savedPoses = Object.create(null);

  const SEAT_MOVE_CODES = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "KeyQ",
    "KeyE",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
    "ShiftLeft",
    "ShiftRight",
  ]);

  const dropSeatKey = (event) => {
    if (!seatLock || !SEAT_MOVE_CODES.has(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("keydown", dropSeatKey, true);
  window.addEventListener("keyup", dropSeatKey, true);

  /** Turn the head without the camera controller, so fly mode keeps its height. */
  function seatLook(dYaw, dPitch) {
    try {
      const viewer = getViewer();
      const cam = viewer?.cameraManager?.camera;
      if (!cam?.angles || !viewer?.cameraManager) return;
      const pitch = Math.max(-75, Math.min(75, cam.angles.x + dPitch));
      cam.angles.set(pitch, cam.angles.y + dYaw, 0);
      viewer.cameraManager.snap();
      viewer.global.app.renderNextFrame = true;
    } catch {}
  }

  const seatTouches = new Map();

  function getViewer() {
    return window.__ssv || window.__thymosViewer || null;
  }

  function waitForViewer(cb) {
    const viewer = getViewer();
    if (viewer) {
      cb(viewer);
      return;
    }
    window.addEventListener(
      "ssv-ready",
      () => {
        const next = getViewer();
        if (next) cb(next);
      },
      { once: true },
    );
  }

  function attachOverlay(viewer, key, fnName, done) {
    const attempt = (n) => {
      window.setTimeout(() => {
        if (window[key]) {
          done?.(window[key]);
          return;
        }
        const fn = window[fnName];
        if (typeof fn === "function") {
          void Promise.resolve(fn(viewer)).then(() => {
            if (window[key]) {
              done?.(window[key]);
              return;
            }
            if (n < 24) attempt(n + 1);
          });
          return;
        }
        if (n < 24) attempt(n + 1);
      }, n === 0 ? 50 : 120);
    };
    attempt(0);
  }

  function waitFirstFrame(viewer, cb) {
    if (window.__thymosFirstFrame) {
      cb(viewer);
      return;
    }
    try {
      viewer.global.events.on("firstFrame", () => cb(viewer));
    } catch {}
    whenFirstFrame(() => cb(viewer));
  }

  function setAnnotationVisible(visible) {
    const overlay = document.getElementById("annotation-overlay");
    if (overlay) overlay.hidden = !visible;
  }

  function applyMeasureMode(enabled) {
    const on = !!enabled;
    document.documentElement.classList.toggle("thymos-measure", on);
    document.body.classList.toggle("measuring", on);
    setAnnotationVisible(!on);
    const layer = window.__thymosDimensions;
    if (layer) {
      layer.setVisible(on);
      layer.setMeasureMode(on);
      if (!on) layer.clearPending?.();
      return;
    }
    if (!on) return;
    waitForViewer((viewer) => {
      waitFirstFrame(viewer, () => {
        attachOverlay(
          viewer,
          "__thymosDimensions",
          "__thymosAttachDimensions",
          (next) => {
            next.setVisible(true);
            next.setMeasureMode(true);
            document.documentElement.classList.add("thymos-measure");
            document.body.classList.add("measuring");
            setAnnotationVisible(false);
          },
        );
      });
    });
  }

  function captureCameraPose() {
    try {
      const viewer = getViewer();
      const cam = viewer?.cameraManager?.camera;
      const mode = viewer?.global?.state?.cameraMode;
      if (!cam?.position || !cam?.angles) return null;
      return {
        position: [cam.position.x, cam.position.y, cam.position.z],
        angles: [cam.angles.x, cam.angles.y, cam.angles.z],
        distance: cam.distance,
        fov: cam.fov,
        mode,
      };
    } catch {
      return null;
    }
  }

  function restoreCameraPose(pose) {
    if (!pose || !Array.isArray(pose.position) || !Array.isArray(pose.angles)) {
      return;
    }
    try {
      const viewer = getViewer();
      const cam = viewer?.cameraManager?.camera;
      const state = viewer?.global?.state;
      if (!cam || !viewer?.cameraManager) return;
      cam.position.set(pose.position[0], pose.position[1], pose.position[2]);
      cam.angles.set(pose.angles[0], pose.angles[1], pose.angles[2]);
      if (typeof pose.distance === "number") cam.distance = pose.distance;
      if (typeof pose.fov === "number") cam.fov = pose.fov;
      if (state && pose.mode && state.cameraMode !== pose.mode) {
        state.cameraMode = pose.mode;
      }
      viewer.cameraManager.snap();
      viewer.global.app.renderNextFrame = true;
    } catch {}
  }

  let flyFrame = 0;

  /** Glide to a pose. Fly mode, because anim overrides the pose and walk clamps height. */
  function flyCameraTo(pose, ms, done) {
    if (!pose || !Array.isArray(pose.position) || !Array.isArray(pose.angles)) {
      return;
    }
    const viewer = getViewer();
    const cam = viewer?.cameraManager?.camera;
    const state = viewer?.global?.state;
    if (!cam || !viewer?.cameraManager) return;
    if (flyFrame) cancelAnimationFrame(flyFrame);
    if (state && state.cameraMode !== "fly") state.cameraMode = "fly";

    const from = {
      position: [cam.position.x, cam.position.y, cam.position.z],
      angles: [cam.angles.x, cam.angles.y, cam.angles.z],
    };
    const turn = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
    const delta = [
      turn(from.angles[0], pose.angles[0]),
      turn(from.angles[1], pose.angles[1]),
      turn(from.angles[2], pose.angles[2] || 0),
    ];
    const start = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
      const t = Math.min(1, (now - start) / Math.max(1, ms));
      const k = ease(t);
      try {
        cam.position.set(
          from.position[0] + (pose.position[0] - from.position[0]) * k,
          from.position[1] + (pose.position[1] - from.position[1]) * k,
          from.position[2] + (pose.position[2] - from.position[2]) * k,
        );
        cam.angles.set(
          from.angles[0] + delta[0] * k,
          from.angles[1] + delta[1] * k,
          from.angles[2] + delta[2] * k,
        );
        viewer.cameraManager.snap();
        viewer.global.app.renderNextFrame = true;
      } catch {}
      if (t < 1) {
        flyFrame = requestAnimationFrame(step);
        return;
      }
      flyFrame = 0;
      if (state && pose.mode && pose.mode !== "anim" && state.cameraMode !== pose.mode) {
        state.cameraMode = pose.mode;
      }
      done?.();
    };
    flyFrame = requestAnimationFrame(step);
  }

  /** Sitting uses fly so the eye can drop to the chair. Standing must enter walk, which clamps eye height. */
  function enterWalkMode() {
    if (flyFrame) {
      cancelAnimationFrame(flyFrame);
      flyFrame = 0;
    }
    walkArmed = true;
    try {
      const state = getViewer()?.global?.state;
      if (state && state.cameraMode !== "walk") state.cameraMode = "walk";
    } catch {}
  }

  function resetCameraSpawn() {
    try {
      const viewer = getViewer();
      viewer?.global?.events?.fire("inputEvent", "reset");
      if (viewer?.global?.app) viewer.global.app.renderNextFrame = true;
    } catch {}
  }

  function postToHost(data) {
    try {
      window.parent.postMessage(data, "*");
    } catch {}
  }

  function captureStill() {
    const app = getPlayCanvasApp();
    const canvas =
      app?.graphicsDevice?.canvas ||
      document.getElementById("application-canvas") ||
      document.querySelector("canvas");
    const send = (url) => {
      postToHost({ type: "thymos-snapshot", url: url || "" });
    };
    const read = () => {
      if (!canvas || typeof canvas.toBlob !== "function") {
        try {
          send(canvas && canvas.toDataURL ? canvas.toDataURL("image/jpeg", 0.7) : "");
        } catch {
          send("");
        }
        return;
      }
      try {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              send("");
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              send(typeof reader.result === "string" ? reader.result : "");
            };
            reader.onerror = () => send("");
            reader.readAsDataURL(blob);
          },
          "image/jpeg",
          0.72,
        );
      } catch {
        send("");
      }
    };
    if (app && typeof app.once === "function") {
      app.renderNextFrame = true;
      app.once("frameend", read);
      return;
    }
    read();
  }

  function bindMeasureOverlays() {
    if (!MEASURE_MODE) return;
    applyMeasureMode(true);
  }

  function bindAnnotationOverlay() {
    if (MEASURE_MODE) return;
    if (EDIT_MODE) document.documentElement.classList.add("thymos-edit");

    let started = false;
    const start = (viewer) => {
      if (started) return;
      started = true;
      const attempt = (n) => {
        window.setTimeout(() => {
          if (window.__thymosAnnotations) return;
          const fn = window.__thymosAttachAnnotations;
          if (typeof fn === "function") {
            void Promise.resolve(fn(viewer)).then(() => {
              if (!window.__thymosAnnotations && n < 24) attempt(n + 1);
            });
            return;
          }
          if (n < 24) attempt(n + 1);
        }, n === 0 ? 50 : 120);
      };
      attempt(0);
    };
    const waitFirstFrame = (viewer) => {
      if (window.__thymosFirstFrame) {
        start(viewer);
        return;
      }
      try {
        viewer.global.events.on("firstFrame", () => start(viewer));
      } catch {}
      whenFirstFrame(() => start(viewer));
    };
    const viewer = window.__ssv || window.__thymosViewer;
    if (viewer) {
      waitFirstFrame(viewer);
      return;
    }
    window.addEventListener("ssv-ready", () => {
      const next = window.__ssv || window.__thymosViewer;
      if (next) waitFirstFrame(next);
    });
  }

  function listenToHost() {
    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin && event.source !== window.parent) {
        return;
      }
      const data = event.data;
      if (!data) return;

      if (data.type === "thymos-perf-set") {
        if (!PERF_AUTO) return;
        setPerformanceMode(!!data.on, "user");
        return;
      }

      if (data.type === "thymos-annotate-place") {
        const annotations = window.__thymosAnnotations;
        if (!EDIT_MODE || !annotations) return;
        annotations.setPlaceMode(!!data.active);
        return;
      }

      if (data.type === "thymos-annotate-update") {
        const annotations = window.__thymosAnnotations;
        if (!EDIT_MODE || !annotations || typeof data.id !== "string") return;
        annotations.applyUpdate(data.id, {
          text: data.text,
          image: data.image,
        });
        return;
      }

      if (data.type === "thymos-annotate-remove") {
        const annotations = window.__thymosAnnotations;
        if (!EDIT_MODE || !annotations || typeof data.id !== "string") return;
        annotations.remove(data.id);
        return;
      }

      if (data.type === "thymos-annotate-hover") {
        const annotations = window.__thymosAnnotations;
        if (!EDIT_MODE || !annotations?.previewNorm) return;
        const nx = Number(data.nx);
        const ny = Number(data.ny);
        if (Number.isFinite(nx) && Number.isFinite(ny)) {
          annotations.previewNorm(nx, ny);
        }
        return;
      }

      if (data.type === "thymos-annotate-marks") {
        const marks = data.marks && typeof data.marks === "object" ? data.marks : {};
        window.__thymosAnnotationMarks = marks;
        window.__thymosAnnotations?.mark?.(marks);
        return;
      }

      if (data.type === "thymos-annotate-move") {
        if (typeof data.id === "string") {
          window.__thymosAnnotations?.move?.(data.id, data.position);
        }
        return;
      }

      if (data.type === "thymos-annotate-extras") {
        const items = Array.isArray(data.items) ? data.items : [];
        window.__thymosAnnotationExtras = items;
        window.__thymosAnnotations?.setExtras?.(items);
        return;
      }

      if (data.type === "thymos-seat") {
        seatLock = !!data.on;
        seatTouches.clear();
        seatExitPending = false;
        if (seatLock) haltMovement();
        setSeatCollision(!seatLock);
        if (!seatLock) {
          const back =
            typeof data.returnKey === "string" ? savedPoses[data.returnKey] : null;
          if (back) {
            // Glide back to the spot where Sit was pressed, then stand in walk.
            flyCameraTo(back, Number(data.ms) || 750, () => enterWalkMode());
          } else {
            enterWalkMode();
          }
        }
        return;
      }

      if (data.type === "thymos-annotate-select") {
        const annotations = window.__thymosAnnotations;
        if (!annotations) return;
        annotations.open(typeof data.id === "string" ? data.id : null);
        return;
      }

      if (data.type === "thymos-annotate-click") {
        const annotations = window.__thymosAnnotations;
        if (data.close) {
          if (annotations) annotations.open(null);
          return;
        }
        if (!annotations) {
          if (data.jump) fireTouchJump();
          return;
        }
        const go = async () => {
          const nx = Number(data.nx);
          const ny = Number(data.ny);
          const x = Number(data.x);
          const y = Number(data.y);
          const hasNorm = Number.isFinite(nx) && Number.isFinite(ny);
          const hasXY = Number.isFinite(x) && Number.isFinite(y);

          if (annotations.isPlaceMode()) {
            if (hasNorm && annotations.commitNorm) {
              await annotations.commitNorm(nx, ny);
              return;
            }
            if (hasXY) {
              await annotations.commitClick(x, y);
              return;
            }
            if (data.center) await annotations.commitCenter();
            return;
          }

          if (data.open === false) {
            if (data.jump) fireTouchJump();
            return;
          }

          if (data.center) {
            if (annotations.openNearCenter()) return;
            if (hasXY && annotations.openNear(x, y)) return;
            annotations.open(null);
            if (data.jump) fireTouchJump();
            return;
          }
          if (!hasXY) return;
          if (annotations.openNear(x, y)) return;
          annotations.open(null);
          if (data.jump) fireTouchJump();
        };
        void go();
        return;
      }

      if (data.type === "thymos-measure-clear") {
        window.__thymosDimensions?.clearMeasurements();
        return;
      }

      if (data.type === "thymos-measure-click") {
        const dimensions = window.__thymosDimensions;
        if (!dimensions) return;
        if (data.center) {
          void dimensions.commitCenter();
          return;
        }
        const x = Number(data.x);
        const y = Number(data.y);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          void dimensions.commitClick(x, y);
        }
        return;
      }

      if (data.type === "thymos-measure") {
        applyMeasureMode(!!data.enabled);
        return;
      }

      if (data.type === "thymos-pose") {
        const key = String(data.key || "");
        if (data.op === "save" && key) {
          const pose = captureCameraPose();
          if (pose) savedPoses[key] = pose;
          return;
        }
        if (data.op === "restore" && key && savedPoses[key]) {
          restoreCameraPose(savedPoses[key]);
          requestAnimationFrame(() => {
            postToHost({ type: "thymos-pose", op: "restore", key, done: true });
          });
          return;
        }
        if (data.op === "read") {
          postToHost({ type: "thymos-camera", pose: captureCameraPose() });
          return;
        }
        if (data.op === "fly") {
          const pose = key ? savedPoses[key] : data.pose;
          flyCameraTo(pose, Number(data.ms) || 900, () => {
            postToHost({ type: "thymos-pose", op: "fly", key, done: true });
          });
          return;
        }
        if (data.op === "spawn") {
          resetCameraSpawn();
          requestAnimationFrame(() => {
            postToHost({ type: "thymos-pose", op: "spawn", done: true });
          });
        }
        return;
      }

      if (data.type === "thymos-snapshot") {
        captureStill();
        return;
      }

      if (data.type === "thymos-resize") {
        resizePlayCanvas();
        return;
      }

      if (data.type === "thymos-walk") {
        walkArmed = !!data.enabled;
        if (walkArmed) {
          forceWalkModeHard();
        } else if (!isInputEnabled()) {
          if (walkBurst) {
            clearInterval(walkBurst);
            walkBurst = 0;
          }
          releasePointerLock();
          killCinematic();
        }
        return;
      }

      if (data.type === "thymos-halt") {
        setInputEnabled(false);
        haltMovement();
        releasePointerLock();
        return;
      }

      if (data.type === "thymos-look") {
        if (!isInputEnabled()) return;
        const canvas = document.querySelector("canvas");
        if (!canvas) return;
        const dx = Number(data.dx) || 0;
        const dy = Number(data.dy) || 0;
        if (!dx && !dy) return;
        if (seatLock) {
          seatLook(-dx * 0.12, -dy * 0.12);
          return;
        }
        if (!walkArmed) enterWalk();
        canvas.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            cancelable: true,
            view: window,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
            movementX: dx,
            movementY: dy,
            clientX: Math.round(window.innerWidth / 2),
            clientY: Math.round(window.innerHeight / 2),
          }),
        );
        return;
      }

      if (data.type === "thymos-look-touch") {
        const phase = String(data.phase || "");
        const id = Number(data.id) || 42;
        const x = Number(data.x) || 0;
        const y = Number(data.y) || 0;
        if (seatLock) {
          const last = seatTouches.get(id);
          if (phase === "move" && last) {
            seatLook((x - last.x) * 0.22, (y - last.y) * 0.22);
          }
          if (phase === "end") seatTouches.delete(id);
          else seatTouches.set(id, { x, y });
          return;
        }
        if (phase === "start" || phase === "move" || phase === "end") {
          applyHostLookTouch(phase, id, x, y);
        }
        return;
      }

      if (data.type === "thymos-zoom") {
        const dir = Number(data.dir);
        if (!dir) return;
        stepZoom(dir, !!data.wrap);
        return;
      }

      if (data.type === "thymos-fullscreen") {
        syncFullscreenView(!!data.full);
        return;
      }

      if (data.type === "thymos-touch") {
        hostTouch = !!data.enabled;
        syncTouchChrome();
        return;
      }

      if (data.type === "thymos-key") {
        const code = String(data.code || "");
        if (code !== "KeyW" && code !== "KeyA" && code !== "KeyS" && code !== "KeyD") {
          return;
        }
        if (!walkArmed) enterWalk();
        sendKey(code, !!data.down);
        return;
      }

      if (data.type === "thymos-joystick") {
        if (seatLock) {
          const x = Number(data.x) || 0;
          const y = Number(data.y) || 0;
          if ((x || y) && !seatExitPending) {
            seatExitPending = true;
            postToHost({ type: "thymos-seat-exit" });
          }
          return;
        }
        if (!walkArmed) enterWalk();
        fireJoystick(data.x, data.y);
        return;
      }

      if (data.type === "thymos-input") {
        setInputEnabled(!!data.enabled);
        if (!isInputEnabled()) {
          haltMovement();
          releasePointerLock();
          if (!walkArmed) {
            if (walkBurst) {
              clearInterval(walkBurst);
              walkBurst = 0;
            }
            killCinematic();
          } else {
            forceWalkMode();
          }
        } else {
          // Desktop "click to look" - they started looking around.
          enterWalk();
        }
      }
    });
  }

  function armWalkOnUserControl() {
    const LOOK_PX = 8;
    let lookFrom = null;

    const clearLook = () => {
      lookFrom = null;
    };

    document.addEventListener(
      "pointerdown",
      (event) => {
        if (walkArmed) return;
        if (isJoystickTarget(event.target)) {
          // Switch to fly/walk in capture, before SuperSplat tracks the
          // stick. Orbit would move the thumb and then ignore it.
          enterWalk();
          return;
        }
        lookFrom = { x: event.clientX, y: event.clientY };
      },
      true,
    );

    document.addEventListener(
      "pointermove",
      (event) => {
        if (walkArmed) return;
        if (isJoystickTarget(event.target)) {
          enterWalk();
          return;
        }
        if (!lookFrom) return;
        const dx = event.clientX - lookFrom.x;
        const dy = event.clientY - lookFrom.y;
        if (dx * dx + dy * dy < LOOK_PX * LOOK_PX) return;
        lookFrom = null;
        enterWalk();
      },
      true,
    );

    document.addEventListener("pointerup", clearLook, true);
    document.addEventListener("pointercancel", clearLook, true);

    window.addEventListener(
      "keydown",
      (event) => {
        if (walkArmed) return;
        if (!MOVE_CODES.includes(event.code)) return;
        enterWalk();
      },
      true,
    );
  }

  function boot() {
    setInputEnabled(!EMBEDDED);
    walkArmed = false;
    listenToHost();
    bindMeasureOverlays();
    bindAnnotationOverlay();
    blockHostScrollConflicts();
    guardJoystickDoubleTap();
    armWalkOnUserControl();
    syncTouchChrome();
    try {
      const mq = window.matchMedia(
        "(max-width: 720px), (hover: none), (pointer: coarse)",
      );
      mq.addEventListener("change", syncTouchChrome);
    } catch {}
    enableGamingControls();
    lockJoystickTo2d();
    if (PERF_AUTO) {
      postPerf(false, true);
      startFpsWatch();
    } else {
      setPerformanceMode(false, "boot");
    }

    if (EMBEDDED) {
      releasePointerLock();
    }

    let waits = 0;
    const waitLoad = window.setInterval(() => {
      if (stillLoading()) {
        if (++waits > 200) clearInterval(waitLoad);
        return;
      }
      clearInterval(waitLoad);
      killCinematic();
      enterWalk();
      keepJoystickReady();
      try {
        const cams = getPlayCanvasCameras(getPlayCanvasApp());
        for (const cam of cams) captureCameraBase(cam);
      } catch {}
      revealWhenReady();
    }, 200);

    let mutating = false;
    const obs = new MutationObserver(() => {
      if (mutating) return;
      mutating = true;
      try {
        enableGamingControls();
        // Performance row is a toggle. Re-applying it on DOM changes clicks
        // it again, and on a phone that reloads the tab.
        if (!PERF_MODE) applyQualityMode();
        killCinematic();
        keepJoystickReady();
        lockJoystickTo2d();
        if (wantsWalk()) {
          forceWalkMode();
        } else if (EMBEDDED && !isInputEnabled()) {
          releasePointerLock();
        }
      } finally {
        queueMicrotask(() => {
          mutating = false;
        });
      }
    });
    obs.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "checked"],
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
