"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./CookieConsent.css";
import GoogleAnalytics from "./GoogleAnalytics";
import { COOKIE_POLICY_URL } from "@/lib/site";

export const CONSENT_COOKIE = "shap3d-consent";
const REOPEN_EVENT = "shap3d-cookie-settings";
type Choice = "all" | "necessary";

const text = {
  en: { body: "We use necessary cookies to remember your language and settings. With your permission we measure visits with Google Analytics and Vercel Analytics. Google Analytics uses statistics cookies.", accept: "Allow statistics", necessary: "Necessary only", policy: "Cookie Policy", label: "Cookie consent" },
  et: { body: "Kasutame vajalikke küpsiseid, et jätta meelde sinu keel ja seaded. Sinu loal mõõdame külastusi Google Analyticsi ja Vercel Analyticsiga. Google Analytics kasutab statistikaküpsiseid.", accept: "Luba statistika", necessary: "Ainult vajalikud", policy: "Küpsiste poliitika", label: "Küpsiste nõusolek" },
  ru: { body: "Мы используем необходимые cookie, чтобы запомнить язык и настройки. С вашего согласия мы измеряем посещения через Google Analytics и Vercel Analytics. Google Analytics использует статистические cookie.", accept: "Разрешить статистику", necessary: "Только необходимые", policy: "Политика cookie", label: "Согласие на cookie" },
  da: { body: "Vi bruger nødvendige cookies til at huske dit sprog og dine indstillinger. Med din tilladelse måler vi besøg med Google Analytics og Vercel Analytics. Google Analytics bruger statistikcookies.", accept: "Tillad statistik", necessary: "Kun nødvendige", policy: "Cookiepolitik", label: "Samtykke til cookies" },
};

function readChoice(): Choice | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=(all|necessary)`));
  return match ? (match[1] as Choice) : null;
}

/** Site-wide cookie banner; statistics (Vercel Analytics + Speed Insights) load only after "Allow statistics". */
export default function CookieConsent() {
  const [choice, setChoice] = useState<Choice | null | undefined>(undefined);
  const [lang, setLang] = useState<keyof typeof text>("en");

  useEffect(() => {
    setChoice(readChoice());
    const l = document.documentElement.lang;
    if (l === "et" || l === "ru" || l === "da") setLang(l);
    const reopen = () => setChoice(null);
    window.addEventListener(REOPEN_EVENT, reopen);
    return () => window.removeEventListener(REOPEN_EVENT, reopen);
  }, []);

  function decide(next: Choice) {
    document.cookie = `${CONSENT_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setChoice(next);
  }

  const t = text[lang];
  const policy = COOKIE_POLICY_URL;
  return (
    <>
      <GoogleAnalytics allowed={choice === "all"} />
      {choice === "all" && <><Analytics /><SpeedInsights /></>}
      {choice === null && (
        <section className="cc-banner" role="region" aria-label={t.label}>
          <p>{t.body} <a href={policy}>{t.policy}</a></p>
          <div className="cc-actions">
            <button type="button" className="cc-primary" onClick={() => decide("all")}>{t.accept}</button>
            <button type="button" className="cc-secondary" onClick={() => decide("necessary")}>{t.necessary}</button>
          </div>
        </section>
      )}
    </>
  );
}

/** Reopens the banner so a visitor can change their choice (used on the Cookie Policy page). */
export function CookieSettingsButton({ children }: { children: ReactNode }) {
  return <button type="button" className="t2-button" onClick={() => window.dispatchEvent(new Event(REOPEN_EVENT))}>{children}</button>;
}
