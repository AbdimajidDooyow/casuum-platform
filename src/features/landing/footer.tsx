import { useEffect, useRef, type ReactNode } from "react";
import type { Locale } from "@/i18n/locale";
import { templates } from "@/features/invitations/originals";
import { BrandMark } from "./brand-mark";
import { Card } from "./collection";
import { words } from "./text";
import s from "./footer.module.css";

type FooterProps = {
  lang: Locale;
  children: ReactNode;
};

function Envelope({ lang }: { lang: Locale }) {
  const template = templates[1];
  return (
    <div className={s.mail} aria-hidden="true" data-footer-envelope>
      <div className={s.envelope}>
        <div className={s.lining} />
        <div className={s.letter} data-footer-letter>
          <Card template={template} lang={lang} cover />
        </div>
        <div className={s.pocket}>
          <span />
        </div>
        <div className={s.seal}>
          <BrandMark />
        </div>
      </div>
    </div>
  );
}

export function Footer({ lang, children }: FooterProps) {
  const t = words[lang];
  const footer = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = footer.current;
    if (!el) return;
    let disposed = false;
    let revert: (() => void) | undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void import("./footer-motion")
      .then(({ animateFooter }) => {
        if (!disposed) revert = animateFooter(el);
      })
      .catch(() => {}); // The artwork and links work without animation.
    return () => {
      disposed = true;
      revert?.();
    };
  }, []);
  return (
    <footer className={s.footer} ref={footer}>
      <div className={s.invite}>
        <div className={s.cta}>
          <h2>
            {t.closing[0]} <em>{t.closing[1]}</em>
          </h2>
          {children}
        </div>
        <Envelope lang={lang} />
      </div>
      <div className={s.signature}>
        <nav aria-label={t.footerNav}>
          <a href="#invitations">{t.gallery}</a>
          <a href="#how-it-works">{t.guide}</a>
          <a href="#replies">{t.replies}</a>
          <a href="#faq">{t.faq}</a>
        </nav>
        <div className={s.word} aria-hidden="true">
          {Array.from("Casuum", (letter, i) => (
            <span key={i}>
              <span>{letter}</span>
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
