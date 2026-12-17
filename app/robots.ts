import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { siteUrlForHost } from "@/lib/i18n";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "";
  const siteUrl = siteUrlForHost(host);

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/ss/", "/hero-viewer", "/stage", "/scan", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
