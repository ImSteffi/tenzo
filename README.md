# Tenzo

Walkable 3D home tours from phone photos, in any browser.

Tenzo (and its international twin brand Shap3D) turns a room or a whole home into a Gaussian splat scene that visitors walk through like a video game: first-person movement, collision with walls and furniture, true-scale measuring, notes pinned in 3D. No app, no headset, no 360 panorama jumps.

This repository is the public website and tour viewer. It is a clean snapshot of a private repository (built July to December 2026, about 1000 commits); client data, scans and business documents stay private.

**Live site:** [tenzo.ee](https://tenzo.ee) and [shap3d.io](https://shap3d.io) (same code, brand chosen by domain).

## What is in here

| Part | Where | What it does |
| --- | --- | --- |
| Front page | `app/page.tsx`, `app/new4/luxe/` | A scroll story: four phone photos, the 3D scene built from them, a walk through it, a quote form. |
| Scan story | `components/ScanStory/` | Replays where each photo was taken on a floor plan and flies the camera through the real scan positions. |
| Home scan animation | `components/HomeScan/`, `/scan` | A WebGL ray-marched architectural model that is "scanned", taken apart and rebuilt, drawn procedurally in a fragment shader. |
| Splat stage | `components/SplatStage/` | React host for the viewer iframe: touch joystick, look, zoom, measure, notes, fullscreen, performance mode. |
| Viewer routes | `app/hero-viewer/`, `app/stage/`, `app/ss/` | Serve the bundled viewer, stream the scene with HTTP range requests, and optionally proxy scenes published on superspl.at. |
| Viewer add-ons | `public/*.js` | Voxel collision walking, a dimensions overlay (click two points, get metres), 3D annotations, a seat gizmo. |
| Viewer engine | `viewer/` | Build of the SuperSplat viewer on the PlayCanvas engine (MIT). |
| Brand and language | `lib/brand.ts`, `lib/i18n.ts`, `middleware.ts` | One codebase, two brands by host name; English, Estonian and Russian copy. |

## Architecture

```
Browser
  Next.js page (React 19)                       iframe: /hero-viewer or /stage
  ├─ ScanStory / SplatStage  ── postMessage ──►  SuperSplat viewer (PlayCanvas, WebGPU or WebGL)
  │   (scroll, joystick, measure, notes)   ◄──   splat-controls.js, dimensions-overlay.js,
  │                                              annotations-overlay.js (thymos-* messages)
  └─ quote form ──► Web3Forms

Next.js server (Node runtime, Vercel)
  app/hero-viewer/[[...path]]   viewer HTML + engine, scene files from TENZO_SCENE_DIR (range requests)
  app/stage                     the same viewer with no UI, camera driven by the page
  app/ss/[...path]              optional allow-listed proxy for superspl.at scenes
  middleware.ts                 path header, old-link redirects
```

- **Next.js 16** (App Router, Turbopack) with **React 19**, TypeScript, Sass and Tailwind 4.
- The 3D viewer runs in an **iframe**, so a heavy WebGPU scene never blocks page scrolling. Page and viewer talk through a small typed `postMessage` protocol (`thymos-walk`, `thymos-look`, `thymos-measure`, `thymos-pose`, `thymos-settled` and so on).
- **Scenes** are `.sog` (compressed Gaussian splats) or LOD `lod-meta.json` with chunks, plus a `settings.json` (start camera, post effects) and an optional voxel collision grid (`scene.voxel.json` + `.bin`) for walking.
- **Brand by domain:** `tenzo.*` hosts get "Tenzo", everything else "Shap3D"; `brandContent()` swaps display names in copy and metadata, never in URLs or addresses.

## How a tour is made

1. Take photos of the space with a phone (corners aimed at the middle, both sides of every doorway, same light).
2. Reconstruct a Gaussian splat from them. In production this runs in a separate private service; any 3DGS tool works (for example COLMAP plus an open-source trainer such as gsplat, Brush or LichtFeld Studio).
3. Convert the `.ply` to `.sog` with PlayCanvas splat-transform: `npx @playcanvas/splat-transform scene.ply scene.sog`.
4. Optionally build a voxel collision grid so visitors cannot walk through walls.
5. Serve it with this app (below) or embed `/hero-viewer` on any site.

## Run it

Requirements: Node 22 or newer (see `.nvmrc`).

```bash
npm ci
cp .env.example .env.local   # all values are optional
npm run dev                  # http://localhost:3000
```

Checks:

```bash
npm run lint
npm run typecheck
npm test            # unit tests (Vitest)
npm run build
npm run test:e2e    # browser tests (Playwright); first run: npx playwright install chromium
```

### Bring your own scene

The repository ships no scans. To see a tour locally:

```bash
mkdir -p scenes/active                     # git-ignored
cp /path/to/your/scene.sog scenes/active/scene.sog
cp public/hero-settings.json scenes/active/settings.json   # then edit the start camera
# optional: scenes/active/scene.voxel.json + scene.voxel.bin for collision
npm run dev
# open http://localhost:3000/hero-viewer?scene=splat-on
```

Or keep your scenes anywhere outside the repository and point `TENZO_SCENE_DIR` at them. The front page story uses photos and films under `public/sample/` and `public/scenes/` (both git-ignored); without them the page still runs and shows empty frames. Replace the placeholder camera poses in `components/ScanStory/tours.ts` and `app/new4/luxe/hero-loop.ts` with your own scan's.

### Configuration

All configuration is environment variables; see `.env.example`. Nothing is required to build.

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact address in the footer and form errors |
| `NEXT_PUBLIC_WEB3FORMS_KEY` | Quote form delivery |
| `NEXT_PUBLIC_DEMO_TOUR_URL` | The tour behind "Walk through this home" |
| `TENZO_SCENE_DIR` | Folder the hero viewer serves scenes from |
| `NEXT_PUBLIC_GA_ID` | Google Analytics, only after cookie consent |
| `SUPERSPLAT_IDS`, `SUPERSPLAT_SPAWN_ID` | Optional superspl.at proxy allow-list |
| `DEFAULT_DEMO_SCENE_URL` | Optional hosted LOD scene for the older demo component |

## How it was built with agents

The site was built by one person directing AI coding agents rather than typing most of the code by hand. Around 1000 commits went into the private repository: most by Cursor background agents in the first months, later by Claude Code sessions.

The working pattern:

- **Short plain-language briefs, one change at a time.** Each brief said what the visitor should see or feel ("one scroll is one section, never skipped"), not how to code it.
- **Parallel agents on separate branches** for independent parts (viewer controls, copy, pages), merged after review.
- **Review on real devices.** Every change was checked by eye on a phone and a desktop, and agents were sent back with what was wrong.
- **Tests and CI as the safety net.** Unit tests (Vitest) for routing, brand and language logic; Playwright browser tests that screenshot every page; GitHub Actions runs lint, types, tests, build and browser tests on every push.
- **A leak guard** (`.gitleaks.toml` and `.github/workflows/gitleaks.yml`) blocks secrets, email addresses, phone numbers and IBANs from ever entering this public repository.

## Licence

Code: MIT, see `LICENSE`. Third-party parts (viewer engine, fonts) keep their own licences, see `NOTICE.md`. The names Tenzo and Shap3D and their logos are not covered by the licence.
