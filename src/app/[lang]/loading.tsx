"use client";

import { useParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";

export default function Loading() {
  const lang = useParams().lang === "so" ? "so" : "en";
  return (
    <main id="content" tabIndex={-1} className={s.loading} aria-busy="true">
      <p role="status">
        <LoaderCircle aria-hidden="true" />
        {copy[lang].loading}
      </p>
    </main>
  );
}
