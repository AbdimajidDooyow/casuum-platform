import { Check, CheckCheck, Link2, QrCode } from "lucide-react";
import { templates } from "@/features/invitations/originals";
import type { Locale } from "@/i18n/locale";
import { Card } from "./collection";
import { words } from "./text";
import s from "./guide.module.css";

function Stationery({ lang }: { lang: Locale }) {
  return (
    <div className={s.stationery}>
      <div>
        <Card template={templates[1]} lang={lang} cover />
      </div>
      <div>
        <Card template={templates[0]} lang={lang} cover />
      </div>
    </div>
  );
}

function Messages({ lang }: { lang: Locale }) {
  const t = words[lang];
  return (
    <div className={s.messages}>
      <div className={s.link}>
        <span>
          <Link2 />
        </span>
        <div>
          <strong>Hodan &amp; Ali</strong>
          <small>
            {t.dear} {t.defaultName}
          </small>
        </div>
      </div>
      <div className={s.reply}>
        {t.accept} <CheckCheck />
      </div>
    </div>
  );
}

function Pass({ lang }: { lang: Locale }) {
  const t = words[lang];
  return (
    <div className={s.pass}>
      <div>
        <small>{t.entry}</small>
        <strong>{t.defaultName}</strong>
        <span>Hodan &amp; Ali</span>
      </div>
      <QrCode strokeWidth={1.5} />
      <b>
        <Check strokeWidth={3} />
      </b>
    </div>
  );
}

const visuals = [Stationery, Messages, Pass];

export function Guide({ lang }: { lang: Locale }) {
  const t = words[lang];
  return (
    <section id="how-it-works" className={s.guide} aria-labelledby="guide-title">
      <p className={s.kicker}>{t.guide}</p>
      <h2 id="guide-title">
        {t.stepsTitle[0]} <em>{t.stepsTitle[1]}</em>
      </h2>
      <ol role="list">
        {t.steps.map(([title, description], index) => {
          const Visual = visuals[index];
          return (
            <li key={index}>
              <div aria-hidden="true" className={s.art}>
                <Visual lang={lang} />
              </div>
              <h3>
                <span aria-hidden="true">
                  0{index + 1}
                  <svg
                    viewBox="0 0 59 46"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  >
                    <path d="M44 5C30 -1 1 8 2 26C3 52 58 44 57 20C56 0 26 5 16 12" />
                  </svg>
                </span>
                {title}
              </h3>
              <p>{description}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
