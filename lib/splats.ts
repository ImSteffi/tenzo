/**
 * Published SuperSplat scene ids (superspl.at/s?id=<id>) that the /ss proxy may serve. Set SUPERSPLAT_IDS to a
 * comma-separated list of your own 8-character ids; anything else is refused. Empty by default.
 */
export function parseSplatIds(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^[0-9a-f]{8}$/.test(id));
}

export const ALLOWED_SPLAT_IDS: readonly string[] = parseSplatIds(process.env.SUPERSPLAT_IDS);

/**
 * Hero landing tour - local `public/splat` (LOD SOG + voxel collision).
 * Hosted SuperSplat IDs stay on /ss for demos.
 */
export const HERO_SPLAT_ID = "villa";

/** Self-hosted SuperSplat viewer. Loads `/splat/lod-meta.json` + voxels. */
export const HERO_VIEWER_SRC = "/hero-viewer";

/** The one proxied scene whose saved camera is replaced by HERO_TESLA_SPAWN (SUPERSPLAT_SPAWN_ID; optional). */
export const TESLA_SPLAT_ID: string = process.env.SUPERSPLAT_SPAWN_ID ?? "";

/**
 * Hero Tesla spawn - rear 3/4, tail-light height.
 * SuperSplat’s saved camera is the hood view; we rewrite it in /ss HTML.
 * Straighter behind the car, look yawed slightly left.
 */
export const HERO_TESLA_SPAWN = {
  position: [10.55, -1.36597033, -2.45] as [
    number,
    number,
    number,
  ],
  target: [5.32962819, -1.23597033, -3.65] as [number, number, number],
  fov: 75,
};

/** Rewrite inlined SuperSplat `window.sse.settings` cameras for the hero splat. */
export function applyHeroTeslaSpawn(html: string): string {
  const cameras = `"cameras":[{"initial":{"position":[${HERO_TESLA_SPAWN.position.join(",")}],"target":[${HERO_TESLA_SPAWN.target.join(",")}],"fov":${HERO_TESLA_SPAWN.fov}}}]`;
  return html.replace(
    /"cameras"\s*:\s*\[\s*\{\s*"initial"\s*:\s*\{[^}]*\}\s*\}\s*\]/,
    cameras,
  );
}
