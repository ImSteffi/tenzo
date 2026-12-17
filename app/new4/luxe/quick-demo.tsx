"use client";
import { useBrand } from "@/components/BrandProvider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { WEB3FORMS_ACCESS_KEY, markSent, tooSoon } from "@/app/_shared/parts";
import type { SiteLocale } from "@/lib/designLocale";
import Tip from "@/components/Tip";
import { PRIVACY_URL } from "@/lib/site";

export type QuickDemoKind = "real-estate" | "venues" | "film-production" | "premium" | "lite" | "world";
export type QuickDemoSet = { questions: [string, string]; options: [string[], string[]] };
type Set = QuickDemoSet;
const sets: Record<QuickDemoKind, Record<SiteLocale, Set>> = {
  "real-estate": {
    en: { questions: ["What are you selling?", "How many listings a month?"], options: [["A house", "An apartment", "A new development"], ["1–2", "3–5", "6+"]] },
    et: { questions: ["Mida sa müüd?", "Mitu kuulutust kuus?"], options: [["Maja", "Korterit", "Uusarendust"], ["1–2", "3–5", "6+"]] },
    ru: { questions: ["Что вы продаёте?", "Сколько объявлений в месяц?"], options: [["Дом", "Квартиру", "Новостройку"], ["1–2", "3–5", "6+"]] },
    da: { questions: ["Hvad sælger du?", "Hvor mange boliger om måneden?"], options: [["Et hus", "En lejlighed", "Et nybyggeri"], ["1–2", "3–5", "6+"]] },
  },
  venues: {
    en: { questions: ["What kind of venue?", "How big is the space?"], options: [["Event hall", "Conference venue", "Outdoor venue"], ["Under 300 m²", "300–1,000 m²", "Over 1,000 m²"]] },
    et: { questions: ["Millist ürituskohta?", "Kui suur on ruum?"], options: [["Üritussaal", "Konverentsikeskus", "Väliala"], ["Alla 300 m²", "300–1000 m²", "Üle 1000 m²"]] },
    ru: { questions: ["Какая у вас площадка?", "Какая площадь?"], options: [["Зал для мероприятий", "Конференц-площадка", "Открытая площадка"], ["До 300 м²", "300–1000 м²", "Более 1000 м²"]] },
    da: { questions: ["Hvilken slags eventsted?", "Hvor stort er rummet?"], options: [["Eventsal", "Konferencested", "Udendørs eventsted"], ["Under 300 m²", "300–1.000 m²", "Over 1.000 m²"]] },
  },
  "film-production": {
    en: { questions: ["What should we capture?", "When do you need it?"], options: [["A location", "A set", "Props & objects"], ["This month", "Within 3 months", "Just exploring"]] },
    et: { questions: ["Mida peaksime jäädvustama?", "Millal seda vajate?"], options: [["Võttekoha", "Dekoratsiooni", "Rekvisiidid ja objektid"], ["Sel kuul", "3 kuu jooksul", "Uurin võimalusi"]] },
    ru: { questions: ["Что нужно снять?", "Когда это нужно?"], options: [["Локацию", "Декорации", "Реквизит и объекты"], ["В этом месяце", "В ближайшие 3 месяца", "Пока изучаю"]] },
    da: { questions: ["Hvad skal vi fange?", "Hvornår skal du bruge det?"], options: [["En location", "Et set", "Rekvisitter og objekter"], ["Denne måned", "Inden for 3 måneder", "Jeg undersøger bare"]] },
  },
  premium: {
    en: { questions: ["What should we scan?", "How big is the space?"], options: [["A home", "A venue or shop", "Something else"], ["Under 150 m²", "150–500 m²", "Over 500 m²"]] },
    et: { questions: ["Mida peaksime skannima?", "Kui suur on ruum?"], options: [["Kodu", "Ürituskoha või poe", "Midagi muud"], ["Alla 150 m²", "150–500 m²", "Üle 500 m²"]] },
    ru: { questions: ["Что нужно отсканировать?", "Какая площадь?"], options: [["Дом", "Площадку или магазин", "Другое"], ["До 150 м²", "150–500 м²", "Более 500 м²"]] },
    da: { questions: ["Hvad skal vi scanne?", "Hvor stort er rummet?"], options: [["En bolig", "Et eventsted eller en butik", "Noget andet"], ["Under 150 m²", "150–500 m²", "Over 500 m²"]] },
  },
  lite: {
    en: { questions: ["What are you building?", "Which 3D files do you have?"], options: [["Homes", "Commercial space", "An interior"], ["Revit or IFC", "SketchUp, 3ds Max or Blender", "Not sure yet"]] },
    et: { questions: ["Mida te ehitate?", "Millised 3D-failid teil on?"], options: [["Kodud", "Äripind", "Sisekujundus"], ["Revit või IFC", "SketchUp, 3ds Max või Blender", "Ei tea veel"]] },
    ru: { questions: ["Что вы строите?", "Какие у вас 3D-файлы?"], options: [["Жильё", "Коммерческие помещения", "Интерьер"], ["Revit или IFC", "SketchUp, 3ds Max или Blender", "Пока не знаю"]] },
    da: { questions: ["Hvad bygger I?", "Hvilke 3D-filer har I?"], options: [["Boliger", "Erhverv", "Et interiør"], ["Revit eller IFC", "SketchUp, 3ds Max eller Blender", "Ved ikke endnu"]] },
  },
  world: {
    en: { questions: ["What do you want to show?", "How many rooms?"], options: [["A home", "A venue", "Something else"], ["1–3", "4–6", "7 or more"]] },
    et: { questions: ["Mida soovid näidata?", "Mitu ruumi?"], options: [["Kodu", "Ürituskohta", "Midagi muud"], ["1–3", "4–6", "7 või rohkem"]] },
    ru: { questions: ["Что вы хотите показать?", "Сколько помещений?"], options: [["Дом", "Площадку", "Другое"], ["1–3", "4–6", "7 и больше"]] },
    da: { questions: ["Hvad vil du vise?", "Hvor mange rum?"], options: [["En bolig", "Et eventsted", "Noget andet"], ["1–3", "4–6", "7 eller flere"]] },
  },
};

const copy = {
  en: { step: "Step {n} of 3", ask: "Where do we send your quote?", placeholder: "Email or phone", tip: "We only use it to send your quote. No newsletter.", send: "Send", back: "Back", invalid: "Enter an email address or a phone number.", sending: "Sending…", done: "Done. Your quote is on its way.", doneSub: "We'll be in touch soon.", error: "Couldn't send. Try again, or email us.", privacy: "We use your contact only to send the quote.", privacyLink: "Privacy Policy" },
  et: { step: "Samm {n}/3", ask: "Kuhu pakkumine saata?", placeholder: "E-post või telefon", tip: "Kasutame seda ainult pakkumise saatmiseks. Uudiskirja ei saada.", send: "Saada", back: "Tagasi", invalid: "Sisesta e-posti aadress või telefoninumber.", sending: "Saadan…", done: "Valmis. Pakkumine on teel.", doneSub: "Võtame peagi ühendust.", error: "Saatmine ebaõnnestus. Proovi uuesti või kirjuta meile.", privacy: "Kasutame sinu kontakti ainult pakkumise saatmiseks.", privacyLink: "Privaatsuspoliitika" },
  ru: { step: "Шаг {n} из 3", ask: "Куда отправить предложение?", placeholder: "E-mail или телефон", tip: "Используем только чтобы отправить вам предложение. Без рассылок.", send: "Отправить", back: "Назад", invalid: "Введите e-mail или номер телефона.", sending: "Отправляем…", done: "Готово. Предложение уже в пути.", doneSub: "Мы скоро свяжемся с вами.", error: "Не удалось отправить. Попробуйте ещё раз или напишите нам.", privacy: "Мы используем ваш контакт только для отправки предложения.", privacyLink: "Политика конфиденциальности" },
  da: { step: "Trin {n} af 3", ask: "Hvor skal vi sende dit tilbud hen?", placeholder: "E-mail eller telefon", tip: "Vi bruger det kun til at sende dit tilbud. Intet nyhedsbrev.", send: "Send", back: "Tilbage", invalid: "Skriv en e-mailadresse eller et telefonnummer.", sending: "Sender…", done: "Færdig. Dit tilbud er på vej.", doneSub: "Vi kontakter dig snart.", error: "Det kunne ikke sendes. Prøv igen, eller skriv til os.", privacy: "Vi bruger kun din kontakt til at sende tilbuddet.", privacyLink: "Privatlivspolitik" },
} satisfies Record<SiteLocale, object>;

/** An email (x@y.z) or a phone number with at least 6 digits. */
export const isContact = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.replace(/\D/g, "").length >= 6;

/** Questions and labels for a page with its own languages (e.g. /asia); `enSet` keeps the email to us in English. */
export type QuickDemoText = { set: Set; enSet: Set; copy: typeof copy.en; lang: string };

/** One question at a time: two taps and one field instead of a long form; ends in a quote request. */
export default function QuickDemo({ locale, kind = "real-estate", text }: { locale: SiteLocale; kind?: QuickDemoKind | (string & {}); text?: QuickDemoText }) {
  const brand = useBrand(); // so the inbox shows which site the request came from
  const c = text?.copy ?? copy[locale];
  const set = text?.set ?? sets[kind as QuickDemoKind][locale];
  const enSet = text?.enSet ?? sets[kind as QuickDemoKind].en;
  const questions = [...set.questions, c.ask];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "invalid" | "sending" | "error" | "done">("idle");

  function choose(option: string) {
    setAnswers(previous => [...previous.slice(0, step), option]);
    setStep(step + 1);
  }

  const question = useRef<HTMLHeadingElement>(null);
  const initialFocus = useRef(true);
  useEffect(() => {
    if (initialFocus.current) { initialFocus.current = false; return; }
    if (step < 2) question.current?.focus({ preventScroll: true });
  }, [step]);

  // The answer the visitor tapped, as the English option at the same position, so the email is readable to us.
  const english = (i: number) => enSet.options[i][set.options[i].indexOf(answers[i])] ?? answers[i];

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = contact.trim();
    if (new FormData(event.currentTarget).get("botcheck") || tooSoon()) { setState("done"); return; }
    if (!isContact(value)) { setState("invalid"); return; }
    setState("sending");
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `${brand} quote request (${kind}): ${english(0)}, ${english(1)}`,
          from_name: `${brand} quote request`,
          message: `${enSet.questions[0]} ${english(0)}\n${enSet.questions[1]} ${english(1)}\nContact: ${value}\nLanguage: ${text?.lang ?? locale}`,
          ...(value.includes("@") ? { email: value } : { phone: value }),
        }),
      });
      const result = (await response.json()) as { success?: boolean };
      const ok = response.ok && result.success;
      if (ok) markSent();
      setState(ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return <div className="q3-card q3-done" role="status"><div className="q3-dots" aria-hidden="true"><i data-on /><i data-on /><i data-on /></div><h3>{c.done}</h3><p>{c.doneSub}</p><span className="q3-check" aria-hidden="true"><Check size={28} strokeWidth={3} /></span></div>;
  }

  return (
    <div className="q3-card">
      <p className="q3-step">{c.step.replace("{n}", String(step + 1))}</p>
      <div className="q3-dots" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} data-on={i < step || undefined} data-current={i === step || undefined} />)}</div>
      <div className="q3-body" key={step}>
        <h3 ref={question} tabIndex={-1} id="q3-question">{questions[step]}</h3>
        {step < 2 ? (
          <div className="q3-options" role="group" aria-labelledby="q3-question">
            {set.options[step].map(option => <button key={option} type="button" aria-pressed={answers[step] === option} onClick={() => choose(option)}>{option}</button>)}
          </div>
        ) : (
          <form className="q3-form" onSubmit={send} aria-busy={state === "sending"} noValidate>
            <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true" hidden />
            <span className="q3-field"><input aria-labelledby="q3-question" aria-describedby={state === "invalid" || state === "error" ? "q3-error" : undefined} aria-invalid={state === "invalid" || undefined} autoFocus autoCapitalize="none" autoCorrect="off" enterKeyHint="send" inputMode="email" autoComplete="email" placeholder={c.placeholder} value={contact} onChange={event => { setContact(event.target.value); if (state === "invalid") setState("idle"); }} /><Tip text={c.tip} /></span>
            <button className="t2-button" type="submit" disabled={state === "sending"}>{state === "sending" ? c.sending : c.send}<ArrowUpRight size={18} /></button>
            {(state === "invalid" || state === "error") && <p id="q3-error" className="q3-error" role="alert">{state === "invalid" ? c.invalid : c.error}</p>}
            <p className="q3-privacy">{c.privacy} <a href={PRIVACY_URL}>{c.privacyLink}</a></p>
          </form>
        )}
      </div>
      {step > 0 && <button type="button" className="q3-back" disabled={state === "sending"} onClick={() => { setStep(step - 1); setState("idle"); }}><ArrowLeft size={16} />{c.back}</button>}
    </div>
  );
}
