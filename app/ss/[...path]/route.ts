import type { NextRequest } from "next/server";

import {
  ALLOWED_SPLAT_IDS,
  applyHeroTeslaSpawn,
  TESLA_SPLAT_ID,
} from "@/lib/splats";
import { wrapSplatViewerHtml } from "@/lib/splatViewerShell";

const UPSTREAM = "https://superspl.at";
const ALLOWED_IDS = new Set<string>(ALLOWED_SPLAT_IDS);

/** Browser + CDN TTL for proxied splat assets (not viewer HTML).
 *  Splat id is in the URL - bump id when the file changes. */
const ASSET_CACHE_SECONDS = 30 * 24 * 60 * 60;

function isAllowedProxyPath(path: string[], searchParams: URLSearchParams): boolean {
  if (path.some((segment) => segment === ".." || segment.includes("\\"))) {
    return false;
  }

  // Viewer entry: /ss/s?id=<allowed>
  if (path[0] === "s" && path.length === 1) {
    const id = searchParams.get("id");
    return id != null && ALLOWED_IDS.has(id);
  }

  // Viewer assets resolved under <base href="/ss/s/">
  if (path[0] === "s" && path.length >= 2) {
    return true;
  }

  // Current SuperSplat shell loads /assets/* from the site root.
  if (path[0] === "assets" && path.length >= 2) {
    return true;
  }

  return false;
}

/** Brave/uBlock block Sentry CDNs (ERR_BLOCKED_BY_CLIENT). */
function stripUpstreamTelemetry(html: string): string {
  let next = html;
  next = next.replace(
    /<script\b[^>]*browser\.sentry-cdn\.com[^>]*>\s*<\/script>/gi,
    "",
  );
  next = next.replace(
    /<script>\s*\(\s*function\s*\(\s*\)\s*\{\s*function\s+initSentry\s*\([\s\S]*?<\/script>/i,
    "",
  );
  return next;
}

/** Publish the viewer on window.__ssv so annotation picking can see it. */
function hookViewerGlobals(js: string): string {
  let next = js;
  const needle = 'o.on("firstFrame",()=>{c.animationPaused=';
  const hooked =
    'o.on("firstFrame",()=>{window.__ssv=this,window.dispatchEvent(new Event("ssv-ready")),c.animationPaused=';
  if (next.includes(needle)) next = next.replace(needle, hooked);
  // The inline "force WebGL" snippet is gone from the new shell. The choice
  // lives in the bundle, and WebGPU on a phone reloads the tab when
  // performance mode reallocates the scene.
  next = next.replace('l.has("webgl")?"webgl":"webgpu"', '"webgl"');
  return next;
}

function assetCacheValue(): string {
  return `public, max-age=${ASSET_CACHE_SECONDS}, stale-while-revalidate=86400`;
}

function injectViewerHtml(
  html: string,
  splatId?: string | null,
  seatEdit = false,
): string {
  let next = html.replace(
    /<base\s+href=["']\/s\/["']\s*\/?>/i,
    '<base href="/ss/s/">',
  );

  // Root-absolute bundle URLs skip <base> and 404 on our origin.
  next = next.replace(
    /((?:src|href)=["'])\/assets\//g,
    "$1/ss/assets/",
  );
  // Bust the cached bundle after we hook window.__ssv into it.
  next = next.replace(
    /(src=["']\/ss\/assets\/[^"']+\.js)(["'])/g,
    "$1?thymos=2$2",
  );

  // Force WebGL - WebGPU stalls ready on many demo devices.
  next = next.replace(
    /const renderer = url\.searchParams\.has\('webgl'\) \? 'webgl' : 'webgpu';/,
    "const renderer = 'webgl';",
  );

  if (TESLA_SPLAT_ID && splatId === TESLA_SPLAT_ID) {
    next = applyHeroTeslaSpawn(next);
  }

  next = stripUpstreamTelemetry(next);

  const wrapped = wrapSplatViewerHtml(next);
  if (!seatEdit) return wrapped;
  return wrapped.replace(
    "</body>",
    '<script src="/seat-gizmo.js?v=1"></script></body>',
  );
}

async function proxy(request: NextRequest, path: string[]) {
  const incoming = new URL(request.url);

  if (!isAllowedProxyPath(path, incoming.searchParams)) {
    return new Response("Not found", { status: 404 });
  }

  const targetPath = path.length ? path.join("/") : "";
  const target = new URL(`${UPSTREAM}/${targetPath}`);
  const upstreamSearch = new URLSearchParams(incoming.search);
  upstreamSearch.delete("edit");
  upstreamSearch.delete("notes");
  upstreamSearch.delete("static");
  upstreamSearch.delete("perf");
  upstreamSearch.delete("thymos");
  upstreamSearch.delete("seatedit");
  target.search = upstreamSearch.toString();

  const upstream = await fetch(target.toString(), {
    headers: {
      accept: request.headers.get("accept") || "*/*",
      "user-agent": request.headers.get("user-agent") || "thymos-splat-proxy",
    },
    redirect: "follow",
  });

  const contentType = upstream.headers.get("content-type") || "";
  const isViewerHtml =
    contentType.includes("text/html") &&
    path[0] === "s" &&
    (path.length === 1 || (path.length === 2 && path[1] === ""));

  const headers = new Headers();
  if (contentType) headers.set("content-type", contentType);

  if (isViewerHtml) {
    // Injected shell must stay fresh after Vercel deploys (site/control updates).
    headers.set("cache-control", "no-store");
    const html = injectViewerHtml(
      await upstream.text(),
      incoming.searchParams.get("id"),
      incoming.searchParams.get("seatedit") === "1",
    );
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(html, { status: upstream.status, headers });
  }

  const filename = path[path.length - 1] || "";
  if (path[0] === "assets" && filename.endsWith(".js") && upstream.ok) {
    const js = hookViewerGlobals(await upstream.text());
    headers.set("content-type", "text/javascript; charset=utf-8");
    const cache = assetCacheValue();
    headers.set("cache-control", cache);
    headers.set("cdn-cache-control", cache);
    headers.set("vercel-cdn-cache-control", cache);
    return new Response(js, { status: upstream.status, headers });
  }

  // 30d: demo refreshes reuse heavy splat assets; new id = new cache key.
  const assetCache = assetCacheValue();
  headers.set("cache-control", assetCache);
  headers.set("cdn-cache-control", assetCache);
  headers.set("vercel-cdn-cache-control", assetCache);

  const etag = upstream.headers.get("etag");
  if (etag) headers.set("etag", etag);
  const lastModified = upstream.headers.get("last-modified");
  if (lastModified) headers.set("last-modified", lastModified);

  return new Response(upstream.body, { status: upstream.status, headers });
}

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { path = [] } = await context.params;
  return proxy(request, path);
}
