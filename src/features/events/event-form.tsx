"use client";

import styles from "./event-form.module.css";

import { useActionState, useState, useRef } from "react";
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
  navigation,
  max = 30,
}: {
  locale: Locale;
  id?: string | null;
  initial?: EventValues;
  navigation?: React.ReactNode;
  max?: number;
}) {
  const t = copy[locale],
    l = labels[locale];
  const [step, setStep] = useState(0);
  const [message, action, pending] = useActionState(saveEvent.bind(null, locale, id), "");
  const edit = Boolean(id),
    titles = [l.what, l.when, l.who];
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({
    title: initial?.title ?? "",
    occasion: initial?.occasion ?? "wedding",
    date: initial?.date ?? "",
    time: initial?.time || "18:00",
    venue: initial?.venue ?? "",
    zone: initial?.zone || "Africa/Mogadishu",
    capacity: String(initial?.capacity ?? Math.min(20, max)),
    deadline: initial?.deadline ?? "",
  });
  function move(index: number) {
    setStep(index);
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[data-current="true"] input')?.focus(),
    );
  }
  function next(button: HTMLButtonElement) {
    const fieldset = button.form?.querySelector<HTMLElement>('[data-current="true"]');
    const inputs = fieldset?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select");
    if (inputs && Array.from(inputs).every((input) => input.reportValidity())) move(step + 1);
  }
  return (
    <main id="content" tabIndex={-1} className={s.formPage}>
      {navigation ?? (
        <Link className={s.quiet} href={`/${locale}/events`}>
          ← {t.events}
        </Link>
      )}
      {!edit && (
        <div className={styles.steps}>
          <progress max={3} value={step + 1} aria-label={l.step} />
          <p className={s.eyebrow}>
            {l.step} {step + 1} {l.of} 3
          </p>
        </div>
      )}
      <h1 aria-live="polite" className={s.heading}>
        {edit ? t.details : titles[step]}
      </h1>
      {!edit && step === 2 && (
        <div className={styles.review}>
          <strong>{values.title}</strong>
          <p>
            {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
              new Date(values.date + "T12:00Z"),
            )}{" "}
            · {values.time}
            {values.venue && " · " + values.venue}
          </p>
        </div>
      )}
      <form
        ref={formRef}
        onKeyDown={(e) => {
          if (!edit && step < 2 && e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            e.currentTarget.querySelector<HTMLButtonElement>("button[data-next]")?.click();
          }
        }}
        action={action}
        className={s.form}
      >
        <fieldset hidden={!edit && step !== 0} data-current={step === 0}>
          <div className={s.form}>
            <label className={s.field}>
              {t.title}
              <input
                name="title"
                required
                pattern={".*\\S.*"}
                maxLength={150}
                value={values.title}
                onChange={(e) => setValues({ ...values, title: e.target.value })}
              />
            </label>
            <label className={s.field}>
              {t.kind}
              <select
                name="occasion"
                value={values.occasion}
                onChange={(e) =>
                  setValues({ ...values, occasion: e.target.value as EventValues["occasion"] })
                }
              >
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
                <input
                  name="date"
                  type="date"
                  required
                  value={values.date}
                  onChange={(e) => setValues({ ...values, date: e.target.value })}
                />
              </label>
              <label className={s.field}>
                {t.time}
                <input
                  name="time"
                  type="time"
                  required
                  value={values.time}
                  onChange={(e) => setValues({ ...values, time: e.target.value })}
                />
              </label>
            </div>
            <label className={s.field}>
              {l.optional}
              <input
                name="venue"
                maxLength={300}
                value={values.venue}
                onChange={(e) => setValues({ ...values, venue: e.target.value })}
              />
            </label>
            <details>
              <summary className={s.quiet}>
                {l.zone} · {values.zone}
              </summary>
              <label className={s.field}>
                {l.zone}
                <input
                  name="zone"
                  maxLength={100}
                  required
                  value={values.zone}
                  onChange={(e) => setValues({ ...values, zone: e.target.value })}
                />
              </label>
            </details>
          </div>
        </fieldset>
        <fieldset hidden={!edit && step !== 2} data-current={step === 2}>
          <label className={s.field}>
            {t.capacity}
            <input
              type="number"
              inputMode="numeric"
              required
              name="capacity"
              value={values.capacity}
              onChange={(e) => setValues({ ...values, capacity: e.target.value })}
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
            <input
              type="datetime-local"
              name="deadline"
              value={values.deadline}
              onChange={(e) => setValues({ ...values, deadline: e.target.value })}
            />
          </label>
        )}
        {message && <Notice error>{message === "limit" ? l.limit : t.invalid}</Notice>}
        <div className={s.actions}>
          {!edit && step > 0 && (
            <button type="button" className={s.secondary} onClick={() => move(step - 1)}>
              {t.previous}
            </button>
          )}
          {!edit && step < 2 ? (
            <button
              type="button"
              key="next"
              data-next
              className={s.primary}
              onClick={(e) => next(e.currentTarget)}
            >
              {t.next}
              <ArrowRight />
            </button>
          ) : (
            <button aria-busy={pending} key="save" disabled={pending} className={s.primary}>
              {edit ? t.save : t.newEvent}
              <ArrowRight />
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
