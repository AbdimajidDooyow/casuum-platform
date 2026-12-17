import Link from "next/link";
import { BookOpen, Languages } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import s from "./event-book.module.css";

export function BookHeader({
  locale,
  switchPath,
  workspace = false,
}: {
  locale: Locale;
  switchPath: string;
  workspace?: boolean;
}) {
  const t = copy[locale];
  return (
    <>
      <a className={s.skip} href="#content">
        {t.skip}
      </a>
      <header className={s.mast}>
        <Link className={s.brand} href={workspace ? `/${locale}/events` : "/"} aria-label="Casuum">
          <BookOpen aria-hidden="true" strokeWidth={1.3} />
          <span>
            casuum<i>.</i>
          </span>
        </Link>
        <nav className={s.nav} aria-label={t.workspace}>
          {workspace && <Link href={`/${locale}/account`}>{t.account}</Link>}
          <details className={s.language}>
            <summary
              aria-label={
                locale === "en" ? "English, switch language" : "Af Soomaali, beddel luqadda"
              }
            >
              <Languages size={16} aria-hidden="true" />
              {locale === "en" ? "English" : "Af Soomaali"}
            </summary>
            <nav aria-label={locale === "en" ? "Choose language" : "Dooro luqad"}>
              {(["en", "so"] as const).map((l) => (
                <Link
                  key={l}
                  lang={l}
                  hrefLang={l}
                  aria-current={l === locale ? "page" : undefined}
                  href={`/${l}/${switchPath}`}
                >
                  {l === "en" ? "English" : "Af Soomaali"}
                </Link>
              ))}
            </nav>
          </details>
        </nav>
      </header>
    </>
  );
}
export function BookCover({ locale }: { locale: Locale }) {
  return (
    <div className={s.cover} aria-hidden="true">
      <svg viewBox="0 0 200 280" fill="none" stroke="currentColor" strokeWidth=".8">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M${20 + i * 7} 243V92 Q${20 + i * 7} ${35 + i * 4} 100 ${14 + i * 5} Q${180 - i * 7} ${35 + i * 4} ${180 - i * 7} 92V243 Q100 ${285 - i * 5} ${20 + i * 7} 243Z`}
          />
        ))}
        <path d="M91 78l9-14 9 14-9 14zM93 213l7-11 7 11-7 11z" />
      </svg>
      <span className={s.coverTitle}>{copy[locale].workspace}</span>
    </div>
  );
}
export function Notice({
  children,
  error = false,
}: {
  children: React.ReactNode;
  error?: boolean;
}) {
  return (
    <p role={error ? "alert" : "status"} className={s.notice + (error ? " " + s.error : "")}>
      {children}
    </p>
  );
}
