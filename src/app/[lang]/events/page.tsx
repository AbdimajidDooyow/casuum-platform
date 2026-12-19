import { InvitationStack } from "@/components/invitation-stack";
import { JoinTeam } from "@/features/team/forms";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { database } from "@/lib/supabase/server";
import { BookHeader, Notice } from "@/components/event-book";
import { copy, isLocale, eventDate } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function EventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = copy[lang];
  const db = await database();
  if (!(await db.auth.getUser()).data.user) redirect("/" + lang + "/auth/login");
  const n = Math.max(1, Math.min(10000, Number((await searchParams).p) || 1)),
    page = Math.trunc(n);
  const { data, error } = await db.rpc("my_events", { page_start: (page - 1) * 20 });
  return (
    <>
      <BookHeader locale={lang} switchPath="events" workspace />
      <main id="content" tabIndex={-1} className={s.frame}>
        <div className={s.topline}>
          <h1 className={s.display} style={{ position: "relative" }}>
            {t.events}
            <svg
              aria-hidden="true"
              viewBox="0 0 200 12"
              width="44%"
              style={{
                position: "absolute",
                right: 0,
                top: "100%",
                color: "var(--primary)",
                overflow: "visible",
              }}
            >
              <path
                d="M2 9 Q74 -2 198 6 Q148 6 112 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </h1>
          <div className={s.actions}>
            <JoinTeam lang={lang} />
            <Link className={s.primary} href={`/${lang}/events/new`}>
              <Plus aria-hidden="true" />
              {t.newEvent}
            </Link>
          </div>
        </div>
        {error ? (
          <Notice error>{t.failed}</Notice>
        ) : data?.length ? (
          <ul className={s.list}>
            {data.slice(0, 20).map((e) => (
              <li key={e.id}>
                <Link className={s.row} href={`/${lang}/events/${e.id}`}>
                  <span data-state={e.state} className={s.dateTile} aria-hidden="true">
                    <b>{eventDate(e.starts_at, lang, e.timezone, { day: "numeric" })}</b>
                    <span>{eventDate(e.starts_at, lang, e.timezone, { month: "short" })}</span>
                  </span>
                  <span className={s.rowText}>
                    <strong>{e.title}</strong>
                    <small>{t.kinds[e.occasion]}</small>
                  </span>
                  <time className={s.eventTime} dateTime={e.starts_at}>
                    {eventDate(e.starts_at, lang, e.timezone, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                  <span className={s.state} data-state={e.state}>
                    {t.state[e.state]}
                  </span>
                  <ArrowRight aria-hidden="true" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <section className={s.welcome}>
            <div>
              <h2 className={s.sectionTitle}>{t.emptyTitle}</h2>
              <p>{t.emptyText}</p>
            </div>
            <InvitationStack locale={lang} />
          </section>
        )}
        <div className={s.actions}>
          {page > 1 && (
            <Link className={s.quiet} href={`?p=${page - 1}`}>
              {t.previous}
            </Link>
          )}
          {data && data.length > 20 && page < 10000 && (
            <Link className={s.quiet} href={`?p=${page + 1}`}>
              {t.next}
            </Link>
          )}
        </div>
      </main>
    </>
  );
}
