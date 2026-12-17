import { cookies, headers } from "next/headers";

import {
  LOCALE_COOKIE,
  resolveRequestLocale,
  type Locale,
} from "@/lib/i18n";

export async function getRequestLocale(): Promise<Locale> {
  const headerStore = await headers();
  const cookieStore = await cookies();

  return resolveRequestLocale({
    host: headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "",
    pathLocale: headerStore.get("x-tenzo-locale"),
    cookieLocale: cookieStore.get(LOCALE_COOKIE)
      ?.value,
  });
}
