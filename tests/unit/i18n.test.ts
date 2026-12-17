import { afterEach, describe, expect, it, vi } from "vitest";

import en from "@/locales/en.json";
import et from "@/locales/et.json";
import ru from "@/locales/ru.json";
import {
  companyRegisterUrl,
  getDictionary,
  LOCALES,
  resolveRequestLocale,
  siteUrlForHost,
  translate,
} from "@/lib/i18n";

/** Every leaf key of a nested dictionary, as "a.b.c". */
function keys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [prefix.slice(0, -1)];
  return Object.entries(value).flatMap(([k, v]) => keys(v, `${prefix}${k}.`));
}

afterEach(() => vi.unstubAllEnvs());

describe("resolveRequestLocale", () => {
  it("defaults to English on every host", () => {
    expect(resolveRequestLocale({ host: "tenzo.ee" })).toBe("en");
    expect(resolveRequestLocale({ host: "www.shap3d.io" })).toBe("en");
  });

  it("lets the path locale win over the cookie, and the cookie over the default", () => {
    expect(resolveRequestLocale({ host: "x", pathLocale: "ru", cookieLocale: "et" })).toBe("ru");
    expect(resolveRequestLocale({ host: "x", cookieLocale: "et" })).toBe("et");
  });

  it("ignores unknown locale values", () => {
    expect(resolveRequestLocale({ host: "x", pathLocale: "de", cookieLocale: "xx" })).toBe("en");
  });

  it("obeys FORCE_LOCALE for previews", () => {
    vi.stubEnv("FORCE_LOCALE", "et");
    expect(resolveRequestLocale({ host: "x", pathLocale: "ru" })).toBe("et");
  });
});

describe("translate", () => {
  const dict = getDictionary("en");

  it("fills {params} and falls back to the key when missing", () => {
    const fake = { greet: { hello: "Hi {name}, {n} tours" } } as unknown as typeof dict;
    expect(translate(fake, "greet.hello", { name: "Ann", n: 2 })).toBe("Hi Ann, 2 tours");
    expect(translate(dict, "no.such.key")).toBe("no.such.key");
  });
});

describe("dictionaries", () => {
  it("have exactly the same keys in every language, so no page shows a raw key", () => {
    const base = keys(et).sort();
    expect(keys(en).sort()).toEqual(base);
    expect(keys(ru).sort()).toEqual(base);
    for (const locale of LOCALES) expect(getDictionary(locale)).toBeTruthy();
  });
});

describe("site URLs", () => {
  it("keeps a Tenzo host canonical and sends everything else to www.shap3d.io", () => {
    expect(siteUrlForHost("tenzo.ee")).toBe("https://tenzo.ee");
    expect(siteUrlForHost("localhost:3000")).toBe("https://www.shap3d.io");
  });

  it("links the company register in the right language", () => {
    expect(companyRegisterUrl("et")).toContain("/est/company/");
    expect(companyRegisterUrl("en")).toContain("/eng/company/");
  });
});
