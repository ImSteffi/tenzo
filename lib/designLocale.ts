import { cookies, headers } from "next/headers";
import { hostnameForHost } from "./brand";
/** Languages the design pages are written in; Danish only on the quote form. */
export type DesignLocale = "et" | "en" | "ru";
export type SiteLocale = DesignLocale | "da";

export async function getDesignLocale(): Promise<SiteLocale> {
  const forced = (await headers()).get("x-tenzo-locale");
  if (forced === "en" || forced === "et" || forced === "ru" || forced === "da") return forced;
  const saved = (await cookies()).get("tenzo-new2-locale")?.value;
  if (saved === "et" || saved === "ru" || saved === "da" || saved === "en") return saved;
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  return hostnameForHost(host).replace(/^www\./, "") === "shap3d.dk" ? "da" : "en";
}