"use client";
import { useParams } from "next/navigation";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = copy[useParams().lang === "so" ? "so" : "en"];
  return (
    <main className={s.frame}>
      <h1 className={s.heading}>{t.errorTitle}</h1>
      <p className={s.intro}>{t.failed}</p>
      <button className={s.primary} onClick={reset}>
        {t.tryAgain}
      </button>
    </main>
  );
}
