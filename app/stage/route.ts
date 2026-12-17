import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

/**
 * A 3D tour as a stage for a page to direct: the viewer with nothing of its own on show and no input,
 * framed by the page, which places its camera (see public/stage/boot.js). /stage?tour=sample
 */
export async function GET() {
  const template = await readFile(
    path.join(process.cwd(), "viewer/index.html"),
    "utf8",
  );
  const html = template
    .replace('<html lang="et">', '<html lang="en">')
    .replace('<title>3D tuur</title>', '<title>3D stage</title><meta name="robots" content="noindex, nofollow" />')
    .replace('<base href="" />', '<base href="/hero-viewer/" />')
    .replace('<link rel="stylesheet" href="./tenzo.css" />', '')
    .replace('<script type="module" src="./tenzo.js"></script>', '<script type="module" src="/stage/boot.js"></script>')
    .replace('</head>', `<style>
      html, body { background: transparent !important; }
      body > :not(#application-canvas):not(script) { display: none !important; }
      #application-canvas { pointer-events: none; }
    </style></head>`);
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
