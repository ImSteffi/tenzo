import { BrandProvider } from "@/components/BrandProvider";
import { brandForHost, brandContent } from "@/lib/brand";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import CookieConsent from "@/components/CookieConsent";

import { LocaleProvider } from "@/components/LocaleProvider";
import {
  CONTACT_EMAIL,
  getDictionary,
  LEGAL_NAME,
  ogLocale,
  REGISTRY_CODE,
  siteUrlForHost,
  type Locale,
} from "@/lib/i18n";
import { resolveMarket, type Market } from "@/lib/pricing";
import { getRequestLocale } from "@/lib/requestLocale";

import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

async function resolveRequest(): Promise<{
  locale: Locale;
  market: Market;
  pathname: string;
  host: string;
}> {
  const headerStore = await headers();
  const pathMarket = headerStore.get("x-tenzo-market");
  const pathname = headerStore.get("x-tenzo-pathname") ?? "/";
  const host =
    headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "";
  return {
    locale: await getRequestLocale(),
    market: resolveMarket(pathMarket),
    pathname,
    host,
  };
}

function canonicalPath(pathname: string): string {
  if (pathname === "/aus" || pathname === "/aus/") return "/aus";
  if (pathname === "/en" || pathname === "/en/") return "/en";
  return "/";
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, pathname, host } = await resolveRequest();
  const meta = brandContent(getDictionary(locale).tenzo, brandForHost(host));
  const canonical = canonicalPath(pathname);
  const siteUrl =
    siteUrlForHost(host);
  const ogImage = {
    url: `/og?v=brand-mark&locale=${locale}`,
    width: 1200,
    height: 630,
    alt: meta.brand,
  };

  return {
    metadataBase: new URL(siteUrl),
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
      shortcut: "/favicon.svg",
      apple: "/apple-icon",
    },
    title: meta.metaTitle,
    description: meta.metaDescription,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      languages: { en: `${siteUrl}/en`, "en-AU": `${siteUrl}/aus`, "x-default": siteUrl },
    },
    openGraph: {
      type: "website",
      locale: ogLocale(locale),
      alternateLocale: locale === "en" ? ["et_EE"] : ["en_US"],      siteName: meta.brand,
      title: meta.metaTitle,
      description: meta.metaDescription,
      url: canonical,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.metaTitle,
      description: meta.metaDescription,
      images: [ogImage],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, pathname, market, host } = await resolveRequest();
  const brand = brandForHost(host);
  const dict = brandContent(getDictionary(locale), brand);
  const meta = dict.tenzo;
  const canonical = canonicalPath(pathname);
  const siteUrl =
    siteUrlForHost(host);
  const pageUrl = `${siteUrl}${canonical === "/" ? "" : canonical}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#org`,
        name: brand,
        legalName: LEGAL_NAME,
        identifier: {
          "@type": "PropertyValue",
          name:
            locale === "et"
              ? "Registrikood"
              : locale === "ru"
                ? "Регистрационный код"
                : "Registry code",
          value: REGISTRY_CODE,
        },
        url: siteUrl,
        email: CONTACT_EMAIL,
        logo: `${siteUrl}/icon`,
      },
      {
        "@type": "WebSite",
        "@id": `${pageUrl}/#website`,
        name: meta.brand,
        url: pageUrl,
        inLanguage: locale,
        description: meta.metaDescription,
        publisher: { "@id": `${siteUrl}/#org` },
      },
    ],
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <BrandProvider brand={brand}>
        <LocaleProvider locale={locale} market={market} dict={dict}>
          {children}
        </LocaleProvider>
        <CookieConsent />
        </BrandProvider>
      </body>
    </html>
  );
}
