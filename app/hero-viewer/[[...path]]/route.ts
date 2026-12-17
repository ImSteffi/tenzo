import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

import type { NextRequest } from "next/server";


import { wrapSplatViewerHtml } from "@/lib/splatViewerShell";

export const runtime = "nodejs";

/** The bundled SuperSplat viewer (PlayCanvas, MIT): viewer/ at the repository root. */
const PKG = path.join(process.cwd(), "viewer");

const ENGINE_CACHE_SECONDS = 24 * 60 * 60;

/**
 * The scene the hero viewer opens (scene .sog, settings.json, optional voxel collision files). Private scans live outside
 * the repository: set TENZO_SCENE_DIR to their folder. The default, scenes/active/, is git-ignored.
 */
const SPLAT_ON = process.env.TENZO_SCENE_DIR
  ? path.resolve(process.env.TENZO_SCENE_DIR)
  : path.join(process.cwd(), "scenes", "active");

function isSafeName(name: string) {
  return name === "index.js" || name === "index.css";
}

function heroHtml(template: string, annotations: boolean) {
  const next = template
    .replace(/<base\s+href=["'][^"']*["']\s*\/?>/i, '<base href="/hero-viewer/" />')
    .replace(
      /<link\s+rel=["']stylesheet["']\s+href=["']\.\/tenzo\.css["']\s*\/?>/i,
      "",
    )
    .replace(
      /<script\s+type=["']module["']\s+src=["']\.\/tenzo\.js["']\s*>\s*<\/script>/i,
      '<script type="module" src="/hero-boot.js?v=10"></script>',
    );
  return wrapSplatViewerHtml(next, annotations ? undefined : { annotations: false });
}

// GitHub viewer as shipped: its own orbit / fly / walk chrome, no Shap3D shell.
function stockHtml(template: string) {
  return template
    .replace('href="./index.css"', 'href="./index.css?v=native-tools-1"')
    .replace(/<base\s+href=["'][^"']*["']\s*\/?>/i, '<base href="/hero-viewer/" />')
    .replace(
      /<link\s+rel=["']stylesheet["']\s+href=["']\.\/tenzo\.css["']\s*\/?>/i,
      "",
    )
    .replace(
      /<script\s+type=["']module["']\s+src=["']\.\/tenzo\.js["']\s*>\s*<\/script>/i,
      '<script type="module" src="/stock-boot.js?v=40"></script>',
    )
    .replace('<div id="ui" hidden>', '<div id="ui">')
    .replace(
      /(<button id="fpsCamera"[\s\S]*?<\/button>\s*<\/div>)/,
      `$1
                    <div class="buttonGroup">
                        <button id="measureMode" class="controlButton" type="button" aria-label="Measure" aria-pressed="false">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                                <g class="fill"><path d="M4 8.2h16a1 1 0 0 1 1 1v5.6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1zm1.2 1.4v2.2h1.1V9.6H5.2zm2.6 0v3.4h1.1V9.6H7.8zm2.6 0v2.2h1.1V9.6h-1.1zm2.6 0v3.4h1.1V9.6h-1.1zm2.6 0v2.2H17V9.6h-1.4z"/></g>
                            </svg>
                        </button>
                    </div>`,
    )
    .replace(
      "</head>",
      `<style id="stock-help-chrome">
        /* Page draws the key table. SuperSplat's own button row stays in the DOM
           (measure mode is wired to #measureMode) but must not paint. */
        #controlsWrap,
        #infoPanel,
        #walkHint,
        #stock-measure-clear { display: none !important; }

      </style></head>`,
    );
}

async function servePackageFile(name: string) {
  const file = path.join(PKG, name);
  try {
    await stat(file);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const type =
    name.endsWith(".css")
      ? "text/css; charset=utf-8"
      : "text/javascript; charset=utf-8";
  // Keep the bundled engine intact; apply the apartment's narrower walking
  // capsule before its first spawn search, rather than disabling collisions.
  const body = name === "index.js"
    ? (await readFile(file, "utf8")).replace(
        "controllers.walk.collision = collision;",
        `controllers.walk.collision = collision;
        if (window.sse?.config?.apartmentWalk) {
          controllers.walk.capsuleRadius = 0.12;
          controllers.walk.groundProbeRange = 1.4;
        }`,
      ).replace(
        "const scale = pixelRatio * (performanceMode ? 0.5 : 1.0);",
        "const scale = pixelRatio * (performanceMode ? 0.5 : 1.0) * Math.max(0.25, Math.min(1, Number(canvas.dataset.qualityScale) || 1));",
      )
    : (await readFile(file, "utf8")).replaceAll(
        "#controlsWrap > #buttonsContainer",
        ":is(#controlsWrap > #buttonsContainer, #tenzo-viewer-tools)",
      );
  return new Response(body, {
    headers: {
      "content-type": type,
      "cache-control": `public, max-age=${ENGINE_CACHE_SECONDS}`,
    },
  });
}

function splatOnFile(segs: string[]) {
  if (segs[0] !== "splat-on" || segs.length !== 2) return null;
  const name = segs[1];
  if (!/^[\w.-]+$/.test(name) || !/\.(sog|json|bin)$/.test(name)) return null;
  const root = path.resolve(SPLAT_ON);
  const file = path.resolve(root, name);
  if (file !== path.join(root, name)) return null;
  return { file, name };
}

function splatOnType(name: string) {
  return name.endsWith(".json")
    ? "application/json; charset=utf-8"
    : "application/octet-stream";
}

async function serveSplatOn(request: NextRequest, file: string, name: string) {
  let info;
  try {
    info = await stat(file);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const size = info.size;
  const headers: Record<string, string> = {
    "content-type": splatOnType(name),
    "accept-ranges": "bytes",
    "cache-control": "no-cache",
  };
  const range = request.headers.get("range");
  if (!range) {
    if (request.method === "HEAD") {
      headers["content-length"] = String(size);
      return new Response(null, { headers });
    }
    headers["content-length"] = String(size);
    const body = Readable.toWeb(createReadStream(file)) as ReadableStream;
    return new Response(body, { headers });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match) {
    return new Response(null, {
      status: 416,
      headers: { "content-range": `bytes */${size}` },
    });
  }
  const start = match[1] === "" ? 0 : Number(match[1]);
  const end = match[2] === "" ? size - 1 : Number(match[2]);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start > end ||
    start >= size
  ) {
    return new Response(null, {
      status: 416,
      headers: { "content-range": `bytes */${size}` },
    });
  }
  const last = Math.min(end, size - 1);
  headers["content-range"] = `bytes ${start}-${last}/${size}`;
  headers["content-length"] = String(last - start + 1);
  if (request.method === "HEAD") {
    return new Response(null, { status: 206, headers });
  }
  const body = Readable.toWeb(
    createReadStream(file, { start, end: last }),
  ) as ReadableStream;
  return new Response(body, { status: 206, headers });
}

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function HEAD(request: NextRequest, context: RouteContext) {
  return GET(request, context);
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { path: segs = [] } = await context.params;
  const splatOn = splatOnFile(segs);
  if (splatOn) return serveSplatOn(request, splatOn.file, splatOn.name);

  const name = segs[0];

  if (!name || name === "index.html") {
    const template = await readFile(path.join(PKG, "index.html"), "utf8");
    if (request.nextUrl.searchParams.get("stock") === "1") {
      return new Response(stockHtml(template), {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }
    const annotations = request.nextUrl.searchParams.get("scene") !== "splat-on";
    return new Response(heroHtml(template, annotations), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  if (segs.length === 1 && isSafeName(name)) {
    return servePackageFile(name);
  }

  return new Response("Not found", { status: 404 });
}
