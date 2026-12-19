"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default function MissingPage() {
  const lang = useParams().lang === "so" ? "so" : "en";
  return (
    <main className={s.formPage}>
      <p className={s.eyebrow}>Casuum · 404</p>
      <h1 className={s.heading}>
        {lang === "so" ? copy.so.missing : "This page could not be found."}
      </h1>
      <Link href={`/${lang}/events`} className={s.primary}>
        {copy[lang].events}
      </Link>
    </main>
  );
}
