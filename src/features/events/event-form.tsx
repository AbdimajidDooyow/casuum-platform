"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { saveEvent } from "./actions";
import { Notice } from "@/components/event-book";
import s from "@/components/event-book.module.css";
export type EventValues = {
  title: string;
  occasion: keyof typeof copy.en.kinds;
  date: string;
  time: string;
  zone: string;
  capacity: number;
  venue: string;
  deadline?: string;
};
const labels = {
  en: {
    what: "What are you planning?",
    when: "When and where?",
    who: "How many guests?",
    zone: "Time zone",
    step: "Step",
    of: "of",
    limit:
      "Check the guest limit and event details. Reserved seats must fit within the event’s package.",
    optional: "Venue (optional)",
  },
  so: {
    what: "Maxaad qorshaynaysaa?",
    when: "Goorma iyo xaggee?",
    who: "Immisa marti ah?",
    zone: "Aagga waqtiga",
    step: "Tallaabada",
    of: "ee",
    limit:
      "Hubi tirada martida iyo faahfaahinta. Kuraasta loo qoondeeyay waa inay ku jiraan xadka munaasabadda.",
    optional: "Goobta (ikhtiyaari)",
  },
};
export function EventForm({
  locale,
  id = null,
  initial,
  max = 30,
}: {
  locale: Locale;
  id?: string | null;
  initial?: EventValues;
  max?: number;
}) {
  const t = copy[locale],
    l = labels[locale];
  const [step, setStep] = useState(0);
  const [message, action, pending] = useActionState(saveEvent.bind(null, locale, id), "");
  const edit = Boolean(id),
    titles = [l.what, l.when, l.who];
  function next(button: HTMLButtonElement) {
    const fieldset = button.form?.querySelector<HTMLElement>('[data-current="true"]');
    const inputs = fieldset?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select");
    if (inputs && Array.from(inputs).every((input) => input.reportValidity())) setStep(step + 1);
  }
  return (
    <main id="content" tabIndex={-1} className={s.formPage}>
      <Link className={s.quiet} href={`/${locale}/events`}>
        {t.events}
      </Link>
      {!edit && (
        <p className={s.muted}>
          {l.step} {step + 1} {l.of} 3
        </p>
      )}
      <h1 className={s.heading}>{edit ? t.details : titles[step]}</h1>
      <form action={action} className={s.form}>
        <fieldset hidden={!edit && step !== 0} data-current={step === 0}>
          <div className={s.form}>
            <label className={s.field}>
              {t.title}
              <input name="title" required maxLength={150} defaultValue={initial?.title} />
            </label>
            <label className={s.field}>
              {t.kind}
              <select name="occasion" defaultValue={initial?.occasion || "wedding"}>
                {Object.entries(t.kinds).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
        <fieldset hidden={!edit && step !== 1} data-current={step === 1}>
          <div className={s.form}>
            <div className={s.fieldGroup}>
              <label className={s.field}>
                {t.date}
                <input name="date" type="date" required defaultValue={initial?.date} />
              </label>
              <label className={s.field}>
                {t.time}
                <input name="time" type="time" required defaultValue={initial?.time || "18:00"} />
              </label>
            </div>
            <label className={s.field}>
              {l.optional}
              <input name="venue" maxLength={300} defaultValue={initial?.venue} />
            </label>
            <details>
              <summary className={s.quiet}>{l.zone}</summary>
              <label className={s.field}>
                {l.zone}
                <input name="zone" required defaultValue={initial?.zone || "Africa/Mogadishu"} />
              </label>
            </details>
          </div>
        </fieldset>
        <fieldset hidden={!edit && step !== 2} data-current={step === 2}>
          <label className={s.field}>
            {t.capacity}
            <input
              type="number"
              required
              name="capacity"
              defaultValue={initial?.capacity || Math.min(20, max)}
              min={1}
              max={max}
            />
          </label>
        </fieldset>
        {(edit || step === 2) && (
          <p className={s.muted}>
            {locale === "so" ? "Xadka xirmada" : "Package limit"} · {max.toLocaleString(locale)}{" "}
            {id ? (
              <Link className={s.quiet} href={`/${locale}/events/${id}/billing`}>
                {locale === "so" ? "Eeg xirmooyinka" : "See packages"}
              </Link>
            ) : locale === "so" ? (
              "Waxaad kordhin kartaa markaad abuurto munaasabadda."
            ) : (
              "You can upgrade after creating the event."
            )}
          </p>
        )}
        {edit && (
          <label className={s.field}>
            {locale === "en"
              ? "Reply by (optional, event time)"
              : "Waqtiga ugu dambeeya ee jawaabta"}
            <input type="datetime-local" name="deadline" defaultValue={initial?.deadline} />
          </label>
        )}
        {message && <Notice error>{message === "limit" ? l.limit : t.invalid}</Notice>}
        <div className={s.actions}>
          {!edit && step > 0 && (
            <button type="button" className={s.secondary} onClick={() => setStep(step - 1)}>
              {t.previous}
            </button>
          )}
          {!edit && step < 2 ? (
            <button
              type="button"
              key="next"
              className={s.primary}
              onClick={(e) => next(e.currentTarget)}
            >
              {t.next}
              <ArrowRight />
            </button>
          ) : (
            <button key="save" disabled={pending} className={s.primary}>
              {edit ? t.save : t.newEvent}
              <ArrowRight />
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
