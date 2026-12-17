import type { MetadataRoute } from "next";

import { HREFLANG, SITE_URL } from "@/lib/i18n";

/** The pages we want indexed. Viewer routes and previews are left out on purpose (see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL.en, lastModified: new Date(), changeFrequency: "weekly", priority: 1, alternates: { languages: { ...HREFLANG } } },
  ];
}
