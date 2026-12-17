"use client";
import { useEffect } from "react";

/** Google Analytics measurement id: NEXT_PUBLIC_GA_ID. Without it nothing loads. */
const ID = process.env.NEXT_PUBLIC_GA_ID || "";
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

/** Basic consent mode: load Google only after the visitor allows statistics. */
export default function GoogleAnalytics({ allowed }: { allowed: boolean }) {
  useEffect(() => {
    if (!ID || location.hostname === "localhost") return;
    const target = window as AnalyticsWindow;
    const flags = window as unknown as Record<string, unknown>;
    flags[`ga-disable-${ID}`] = !allowed;
    if (!allowed) {
      target.gtag?.("consent", "update", { analytics_storage: "denied" });
      return;
    }
    target.dataLayer ??= [];
    target.gtag ??= function (...args: unknown[]) {
      // Google expects the command's arguments object in the data layer.
      // eslint-disable-next-line prefer-rest-params -- gtag consumes an Arguments object.
      target.dataLayer!.push(arguments);
      void args;
    };
    target.gtag("consent", "update", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied",
    });
    if (!document.getElementById("shap3d-google-analytics")) {
      target.gtag("js", new Date());
      target.gtag("config", ID, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_expires: 60 * 60 * 24 * 365,
      });
      const script = document.createElement("script");
      script.id = "shap3d-google-analytics";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
      document.head.appendChild(script);
    }
    return () => {
      flags[`ga-disable-${ID}`] = true;
      target.gtag?.("consent", "update", { analytics_storage: "denied" });
    };
  }, [allowed]);
  return null;
}

