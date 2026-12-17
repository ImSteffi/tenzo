"use client";

import { useBrand } from "@/components/BrandProvider";
import { useId, useRef, useState, type FormEvent } from "react";

import { useLocale } from "@/components/LocaleProvider";
import {
  companyRegisterUrl,
  CONTACT_EMAIL,
  LEGAL_NAME,
  REGISTRY_CODE,
} from "@/lib/i18n";
import { HERO_SPLAT_ID, HERO_VIEWER_SRC } from "@/lib/splats";
import { PRIVACY_URL } from "@/lib/site";

export const SPLAT = {
  id: HERO_SPLAT_ID,
  src: HERO_VIEWER_SRC,
  titleKey: "tenzo.demoA",
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export type PartStyles = Partial<Record<string, string>>;

export function CompanyLegalLink({ className }: { className?: string }) {
  const { t, locale } = useLocale();
  return (
    <a
      className={className}
      href={companyRegisterUrl(locale)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("tenzo.contactLegalAria")}
    >
      {LEGAL_NAME}
      <span aria-hidden="true"> · </span>
      {REGISTRY_CODE}
    </a>
  );
}

/** Web3Forms access key (client-side). Set NEXT_PUBLIC_WEB3FORMS_KEY; without it the forms cannot send. */
export const WEB3FORMS_ACCESS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY || "";

/**
 * Spam guard for the forms, beside their hidden botcheck field. Bots send within moments of opening a page, and again and
 * again; a person needs more than three seconds and sends once. A send that comes too soon is treated like a caught bot:
 * the form says it went. Only a send that succeeded starts the 30 s wait, so a failed one can be tried again at once.
 */
export function tooSoon() {
  let last = 0;
  try { last = Number(localStorage.getItem("shap3d-sent")) || 0; } catch {}
  const now = Date.now();
  return now - performance.timeOrigin < 3000 || now - last < 30_000;
}
export function markSent() {
  try { localStorage.setItem("shap3d-sent", String(Date.now())); } catch {}
}
const MESSAGE_MAX = 1000;

export function ContactForm({
  styles,
  topic,
}: {
  styles: PartStyles;
  topic?: string;
}) {
  const { t } = useLocale();
  const uid = useId();
  const botcheckRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");

  const brand = useBrand(); // so the inbox shows which site the message came from
  async function copyContactEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "success") return;

    // Honeypot and timing: silent success for bots
    if (botcheckRef.current?.checked || tooSoon()) {
      setStatus("success");
      return;
    }

    const trimmedMessage = message.trim();
    const next = {
      name: name.trim() ? undefined : t("tenzo.contactErrorName"),
      email: EMAIL_RE.test(email.trim())
        ? undefined
        : t("tenzo.contactErrorEmail"),
      message: trimmedMessage
        ? trimmedMessage.length > MESSAGE_MAX
          ? t("tenzo.contactErrorMessageMax")
          : undefined
        : t("tenzo.contactErrorMessage"),
    };
    setErrors(next);
    if (next.name || next.email || next.message) return;

    setStatus("sending");

    const form = event.currentTarget;

    try {
      const formData = new FormData(form);
      formData.set("name", name.trim());
      formData.set("email", email.trim());
      formData.set(
        "message",
        topic ? `${topic}\n\n${trimmedMessage}` : trimmedMessage,
      );
      formData.append("access_key", WEB3FORMS_ACCESS_KEY);
      formData.append(
        "subject",
        topic ? `${brand} ${topic}: ${name.trim()}` : `${brand}: ${name.trim()}`,
      );
      formData.append("from_name", `${brand} contact`);

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as { success?: boolean };

      if (!response.ok || !result.success) {
        setStatus("error");
        return;
      }

      markSent();
      setStatus("success");
      setName("");
      setEmail("");
      setMessage("");
      setErrors({});
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  const label =
    status === "sending"
      ? t("tenzo.contactSending")
      : status === "success"
        ? t("tenzo.contactSuccess")
        : t("tenzo.contactSubmit");

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <input
        ref={botcheckRef}
        type="checkbox"
        name="botcheck"
        className={styles.botcheck}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className={styles.fieldStack}>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={`${uid}-name`}>
            {t("tenzo.contactName")}
          </label>
          <input
            id={`${uid}-name`}
            name="name"
            autoComplete="name"
            placeholder={t("tenzo.contactNamePh") || t("tenzo.contactName")}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (status === "error") setStatus("idle");
            }}
          />
          {errors.name ? (
            <span className={styles.fieldError}>{errors.name}</span>
          ) : null}
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={`${uid}-email`}>
            {t("tenzo.contactEmail")}
          </label>
          <input
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={t("tenzo.contactEmailPh") || t("tenzo.contactEmail")}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (status === "error") setStatus("idle");
            }}
          />
          {errors.email ? (
            <span className={styles.fieldError}>{errors.email}</span>
          ) : null}
        </div>
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={`${uid}-message`}>
            {t("tenzo.contactMessage")}
          </label>
          <textarea
            id={`${uid}-message`}
            name="message"
            rows={4}
            maxLength={MESSAGE_MAX}
            placeholder={
              t("tenzo.contactMessagePh") || t("tenzo.contactMessage")
            }
            value={message}
            onChange={(event) => {
              setMessage(event.target.value.slice(0, MESSAGE_MAX));
              if (status === "error") setStatus("idle");
            }}
          />
          <span className={styles.fieldHint}>
            {message.length}/{MESSAGE_MAX}
          </span>
          {errors.message ? (
            <span className={styles.fieldError}>{errors.message}</span>
          ) : null}
        </div>
      </div>

      {status === "error" ? (
        <span className={styles.fieldError}>{t("tenzo.contactErrorSend")}</span>
      ) : null}

      <div className={styles.formActions}>
        <button
          type="submit"
          className={[
            styles.submit,
            status === "success" ? styles.submitSuccess : "",
          ]
            .filter(Boolean)
            .join(" ")}
          disabled={status === "sending" || status === "success"}
        >
          {status === "success" ? (
            <span className={styles.submitOk} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="1.15em" height="1.15em">
                <circle cx="12" cy="12" r="11" fill="currentColor" />
                <path
                  d="M7.2 12.4 10.3 15.4 16.8 8.6"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          ) : null}
          {label}
        </button>
        <button
          type="button"
          className={styles.mailLink}
          onClick={copyContactEmail}
          aria-label={
            copied
              ? t("tenzo.contactEmailCopiedAria")
              : t("tenzo.contactCopyEmail")
          }
        >
          {copied ? t("tenzo.contactEmailCopied") : CONTACT_EMAIL}
        </button>
        <CompanyLegalLink className={styles.legalLink} />
      </div>
      <p className={styles.privacyNote}>
        {t("tenzo.contactPrivacy")}{" "}
        <a href={PRIVACY_URL}>{t("tenzo.contactPrivacyLink")}</a>
      </p>
    </form>
  );
}
