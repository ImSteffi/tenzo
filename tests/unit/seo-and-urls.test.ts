import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { applyHeroTeslaSpawn, HERO_TESLA_SPAWN, parseSplatIds } from "@/lib/splats";
import { unsplash } from "@/lib/unsplash";

describe("sitemap", () => {
  const urls = sitemap().map((entry) => new URL(entry.url).pathname);

  it("lists the front page", () => {
    expect(urls).toContain("/");
  });

  it("never lists a URL that the middleware redirects away", () => {
    for (const path of urls) {
      expect(path).not.toMatch(/^\/(premium|enterprise|lite|world|basic|asia|amea|americas|destinations|new[234])(\/|$)/);
    }
  });

  it("uses only the canonical www.shap3d.io origin", () => {
    for (const entry of sitemap()) expect(new URL(entry.url).origin).toBe("https://www.shap3d.io");
  });
});

describe("hero splat spawn", () => {
  it("rewrites the SuperSplat camera block and nothing else", () => {
    const html = `<script>window.sse={settings:{"background":1,"cameras": [ { "initial": {"position":[0,0,0],"target":[1,1,1],"fov":60} } ],"x":2}}</script>`;
    const out = applyHeroTeslaSpawn(html);
    expect(out).toContain(`"position":[${HERO_TESLA_SPAWN.position.join(",")}]`);
    expect(out).toContain(`"fov":${HERO_TESLA_SPAWN.fov}`);
    expect(out.startsWith(`<script>window.sse={settings:{"background":1,`)).toBe(true);
    expect(out.endsWith(`,"x":2}}</script>`)).toBe(true);
  });

  it("leaves HTML without a camera block unchanged", () => {
    expect(applyHeroTeslaSpawn("<html></html>")).toBe("<html></html>");
  });

  it("only accepts well-formed SuperSplat ids in the proxy allow-list", () => {
    expect(parseSplatIds(undefined)).toEqual([]);
    expect(parseSplatIds("0123abcd, deadbeef,../etc,ABCDEF12,12345")).toEqual(["0123abcd", "deadbeef"]);
  });
});

describe("unsplash", () => {
  it("routes photos through our own image optimizer so visitors never hit Unsplash", () => {
    const src = unsplash("photo-123", 1200);
    expect(src.startsWith("/_next/image?url=")).toBe(true);
    expect(decodeURIComponent(src)).toContain("https://images.unsplash.com/photo-123?auto=format&fit=crop&w=1200");
    expect(src.endsWith("&w=1200&q=75")).toBe(true);
  });
});
