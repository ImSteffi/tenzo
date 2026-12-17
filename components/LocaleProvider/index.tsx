"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { translate, type Dictionary, type Locale } from "@/lib/i18n";
import { type Market } from "@/lib/pricing";

import { useBrand } from "@/components/BrandProvider";
import { brandContent } from "@/lib/brand";

type Params = Record<string, string | number>;

type LocaleContextValue = {
  locale: Locale;
  market: Market;
  t: (key: string, params?: Params) => string;
  dict: Dictionary;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  market,
  dict,
  children,
}: {
  locale: Locale;
  market: Market;
  dict: Dictionary;
  children: ReactNode;
}) {
  const brand = useBrand();
  const value = useMemo(() => {
    const brandedDict = brandContent(dict, brand);
    return {
      locale,
      market,
      dict: brandedDict,
      t: (key: string, params?: Params) => translate(brandedDict, key, params),
    };
  }, [locale, market, dict, brand]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return ctx;
}
