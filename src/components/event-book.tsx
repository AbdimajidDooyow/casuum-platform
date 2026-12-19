import { Disclosure } from "./disclosure";
import Link from "next/link";
import { CircleUserRound, Globe2, CircleCheck, CircleAlert } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { BrandMark } from "@/features/landing/brand-mark";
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
          <BrandMark />
          Casuum
        </Link>
        <nav className={s.nav} aria-label={t.workspace}>
          {workspace && (
            <Link href={`/${locale}/account`} aria-label={t.account} className={s.account}>
              <CircleUserRound size={22} />
              <span>{t.account}</span>
            </Link>
          )}
          <Disclosure className={s.language}>
            <summary
              aria-label={
                locale === "en" ? "English, switch language" : "Af Soomaali, beddel luqadda"
              }
            >
              <Globe2 size={16} aria-hidden="true" />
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
          </Disclosure>
        </nav>
      </header>
    </>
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
      {error ? <CircleAlert size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}
      <span>{children}</span>
    </p>
  );
}
