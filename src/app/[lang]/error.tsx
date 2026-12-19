"use client";
import Link from "next/link";

import { useParams } from "next/navigation";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const lang = useParams().lang === "so" ? "so" : "en";
  const t = copy[lang];
  return (
    <main className={s.formPage}>
      <h1 className={s.heading}>{t.errorTitle}</h1>
      <p className={s.intro}>{t.failed}</p>
      <div className={s.actions}>
        <button className={s.primary} onClick={reset}>
          {t.tryAgain}
        </button>
        <Link className={s.quiet} href={`/${lang}/events`}>
          {t.events}
        </Link>
      </div>
    </main>
  );
}
