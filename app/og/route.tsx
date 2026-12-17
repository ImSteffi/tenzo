import { brandForHost } from "@/lib/brand";
import { ImageResponse } from "next/og";
import BrandMark from "@/components/BrandMark";

import { getDictionary, isLocale, type Locale } from "@/lib/i18n";

export const alt = "SHAP3D";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function localeFromRequest(request: Request): Locale {
  const url = new URL(request.url);
  const value = url.searchParams.get("locale") ?? "";
  return isLocale(value) ? value : "en";
}

export async function GET(request: Request) {
  const brand = brandForHost(request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host);
  const locale = localeFromRequest(request);
  const meta = getDictionary(locale).tenzo;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px 96px",
          background: "#0D1508",
          color: "#F5FAED",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
          }}
        >
          <BrandMark size={112} />
          <div
            style={{
              fontSize: 40,
              fontWeight: 700,
              letterSpacing: "0.2em",
            }}
          >
            {brand.toUpperCase()}
          </div>
        </div>
        <div
          style={{
            marginTop: 40,
            fontSize: 58,
            fontWeight: 600,
            lineHeight: 1.12,
            letterSpacing: "-0.03em",
            maxWidth: 980,
          }}
        >
          {meta.heroHeadlineAfter}
        </div>
      </div>
    ),
    {
      ...size,
      headers: {
        "Cache-Control": "public, max-age=86400",
      },
    },
  );
}
