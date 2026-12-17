import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function LanguageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <div lang={lang} className={s.book}>
      {children}
    </div>
  );
}
