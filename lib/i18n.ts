import { brandForHost, hostnameForHost } from "./brand";
import en from "@/locales/en.json";
import et from "@/locales/et.json";
import ru from "@/locales/ru.json";

export type Locale = "et" | "en" | "ru";
export type Dictionary = typeof et;

export const LOCALES: Locale[] = ["et", "en", "ru"];
export const LOCALE_COOKIE = "tenzo-locale";

const dictionaries: Record<Locale, Dictionary> = {
  et,
  en: en as Dictionary,
  ru: ru as Dictionary,
};

/** Canonical production origins per locale. All locales live on www.shap3d.io, where shap3d.io redirects. */
export const SITE_URL: Record<Locale, string> = {
  et: "https://www.shap3d.io",
  en: "https://www.shap3d.io",
  ru: "https://www.shap3d.io",
};

export const EN_PATH = `${SITE_URL.et}/en`;
export const AUS_PATH = `${SITE_URL.et}/aus`;

/**
 * Shared hreflang map - page tags, sitemap, and OG must stay in lockstep.
 * English is the default HTML on every host, so there is no et-EE URL.
 */
export const HREFLANG = {
  en: EN_PATH,
  "en-AU": AUS_PATH,
  "x-default": SITE_URL.en,
} as const;

/** Contact address shown on the site. Set NEXT_PUBLIC_CONTACT_EMAIL; the default is a placeholder. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@example.com";

/** Legal entity behind the Shap3D trade mark. */
export const LEGAL_NAME = "Thymos OÜ";
export const REGISTRY_CODE = "17502645";

export function companyRegisterUrl(locale: Locale): string {
  const lang = locale === "et" ? "est" : "eng";
  return `https://ariregister.rik.ee/${lang}/company/${REGISTRY_CODE}`;
}

type Params = Record<string, string | number>;

function getByPath(dict: Dictionary, path: string): string | undefined {
  const parts = path.split(".");
  let current: unknown = dict;

  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }

  return typeof current === "string" ? current : undefined;
}

export function translate(
  dict: Dictionary,
  key: string,
  params?: Params,
): string {
  let value = getByPath(dict, key) ?? key;
  if (!params) return value;

  for (const [name, param] of Object.entries(params)) {
    value = value.replaceAll(`{${name}}`, String(param));
  }
  return value;
}

export function isLocale(value: string): value is Locale {
  return (LOCALES as string[]).includes(value);
}

/**
 * English on every host. The language cookie and `/en` still override.
 * Preview override: FORCE_LOCALE (or NEXT_PUBLIC_FORCE_LOCALE).
 */
export function localeFromHost(_host?: string | null): Locale {
  const forced =
    process.env.FORCE_LOCALE ?? process.env.NEXT_PUBLIC_FORCE_LOCALE;
  if (forced && isLocale(forced)) return forced;
  return "en";
}

/**
 * Full request locale: path `/en` (via middleware `x-tenzo-locale`) wins,
 * then the language picker cookie, then English.
 */
export function resolveRequestLocale(input: {
  host: string | null | undefined;
  pathLocale?: string | null;
  cookieLocale?: string | null;
}): Locale {
  const forced =
    process.env.FORCE_LOCALE ?? process.env.NEXT_PUBLIC_FORCE_LOCALE;
  if (forced && isLocale(forced)) return forced;

  if (input.pathLocale && isLocale(input.pathLocale)) {
    return input.pathLocale;
  }

  if (input.cookieLocale && isLocale(input.cookieLocale)) {
    return input.cookieLocale;
  }

  return localeFromHost(input.host);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function siteUrlForLocale(locale: Locale): string {
  return SITE_URL[locale];
}

/** Canonical origin for this request. Language does not change the host. */
export function siteUrlForHost(host: string | null | undefined): string {
  const hostname = hostnameForHost(host);
  return brandForHost(host) === "Tenzo" ? `https://${hostname}` : SITE_URL.et;
}

export function ogLocale(locale: Locale): string {
  return { et: "et_EE", en: "en_US", ru: "ru_RU" }[locale];
}
