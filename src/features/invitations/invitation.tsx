import Image from "next/image";
import { Print } from "./print";
import type { CSSProperties } from "react";
import { copy, eventDate, type Locale } from "@/i18n/locale";
import { Ornament } from "./ornament";
import type { Design, Template } from "./catalog";
import s from "./invitation.module.css";
export type InvitationEvent = {
  occasion?: Template["occasion"];
  title: string;
  starts_at: string;
  timezone: string;
  venue: string;
  locale: Locale;
};
export function Invitation({
  template: t,
  design = {},
  event,
  photo,
  photos,
  guest,
  animate,
}: {
  template: Template;
  design?: Design;
  event: InvitationEvent;
  photo?: string;
  photos?: string[];
  guest?: string;
  animate?: boolean;
}) {
  if (design.board)
    return (
      <article aria-label={t.name} lang={event.locale}>
        <Print
          template={t}
          event={event}
          design={design}
          photo={photo}
          photos={photos}
          guest={guest}
          animate={animate}
        />
      </article>
    );
  const style = {
    "--stock": t.paper,
    "--print": t.ink,
    "--accent": design.accent || t.ink,
    "--face":
      design.font === "sans"
        ? "var(--font-sans)"
        : design.font === "classic"
          ? "Georgia"
          : undefined,
  } as CSSProperties;
  return (
    <div className={s.paper}>
      <article
        className={s.sheet + " " + s[t.layout ?? "column"]}
        style={style}
        aria-label={t.name}
        lang={event.locale}
      >
        <span className={s.occasion}>{copy[event.locale].kinds[t.occasion]}</span>
        {photo ? (
          <span className={s.photoFrame}>
            <Image unoptimized src={photo} alt="" fill className={s.photo} />
          </span>
        ) : (
          <span className={s.art}>{t.motif && <Ornament motif={t.motif} />}</span>
        )}
        <span className={s.title}>{design.headline || event.title}</span>
        {design.message && <span className={s.message}>{design.message}</span>}
        <span className={s.meta}>
          <time className={s.date} dateTime={event.starts_at}>
            {eventDate(event.starts_at, event.locale, event.timezone, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
          {design.showVenue !== false && event.venue && (
            <span className={s.venue}>{event.venue}</span>
          )}
        </span>
      </article>
    </div>
  );
}
