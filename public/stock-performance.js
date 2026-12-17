// Uses SuperSplat's performance state (resolution + LOD budget) and native UI.
export function attachStockPerformance(viewer, canvas) {
  const { state, events, app } = viewer.global;
  let quality = 100;
  let applying = false;

  const toolbar = document.createElement("div");
  toolbar.id = "tenzo-viewer-tools";
  const group = document.createElement("div");
  group.className = "buttonGroup";
  toolbar.append(group);
  // Move the original buttons, preserving SuperSplat's icons and listeners.
  for (const id of ["settings", "enterFullscreen", "exitFullscreen"]) {
    const button = document.getElementById(id);
    if (button) group.append(button);
  }
  document.body.append(toolbar);
  const style = document.createElement("style");
  style.textContent = `
    #tenzo-viewer-tools { position:fixed; right:max(16px,env(safe-area-inset-right)); bottom:max(16px,env(safe-area-inset-bottom)); display:none !important; z-index:100; }
    #tenzo-viewer-tools button { cursor:pointer !important; }
    #application-canvas { border:0; outline:none; box-shadow:none; }
    #settingsPanel:not(.hidden) { display:block !important; position:fixed; right:16px; bottom:70px; z-index:101; max-width:calc(100vw - 32px); max-height:calc(100dvh - 110px); overflow:auto; }
    #tenzo-quality { display:grid; gap:10px; padding:14px; color:white; font:14px Arial,sans-serif; }
    #tenzo-quality input { width:100%; min-height:32px; accent-color:#d4b574; }
    @media (pointer:coarse) {
      #tenzo-viewer-tools { display:flex !important; }
      #tenzo-keys { display:none !important; }
    }
    @media (any-pointer:fine) {
      #tenzo-viewer-tools { display:none !important; }
    }
  `;
  document.head.append(style);
  const label = document.createElement("label");
  label.id = "tenzo-quality";
  const caption = document.createElement("span");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "25";
  slider.max = "100";
  slider.step = "5";
  slider.setAttribute("aria-label", "Render quality");
  label.append(caption, slider);
  document.getElementById("settingsPanel")?.append(label);

  const apply = () => {
    applying = true;
    const low = quality <= 50;
    canvas.dataset.qualityScale = String(quality / (low ? 50 : 100));
    state.performanceMode = low;
    applying = false;
    app.renderNextFrame = true;
    slider.value = String(quality);
    caption.textContent = `Quality ${quality}%`;
  };
  slider.addEventListener("input", () => {
    quality = Number(slider.value);
    apply();
  });
  // Keep the native performance toggle and manual quality slider synchronized.
  events.on("performanceMode:changed", () => {
    if (applying) return;
    quality = state.performanceMode ? 50 : 100;
    apply();
  });
  apply();
}
