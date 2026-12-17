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
          <h1 className={s.display}>{t.events}</h1>
          <JoinTeam lang={lang} />
          <Link className={s.primary} href={`/${lang}/events/new`}>
            <Plus aria-hidden="true" />
            {t.newEvent}
          </Link>
        </div>
        {error ? (
          <Notice error>{t.failed}</Notice>
        ) : data?.length ? (
          <table className={s.eventTable}>
            <thead>
              <tr>
                <th scope="col">{lang === "en" ? "Event" : "Munaasabad"}</th>
                <th scope="col">{lang === "en" ? "Date" : "Taariikh"}</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 20).map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link className={s.row} href={`/${lang}/events/${e.id}`}>
                      <span className={s.dateTile} aria-hidden="true">
                        <b>{eventDate(e.starts_at, lang, e.timezone, { day: "numeric" })}</b>
                        <span>{eventDate(e.starts_at, lang, e.timezone, { month: "short" })}</span>
                      </span>
                      <span className={s.rowText}>
                        <strong>{e.title}</strong>
                        <small>
                          {t.kinds[e.occasion]} · {t.state[e.state]}
                        </small>
                        <time className={s.mobileDate} dateTime={e.starts_at}>
                          {eventDate(e.starts_at, lang, e.timezone, { dateStyle: "medium" })}
                        </time>
                      </span>
                      <ArrowRight aria-hidden="true" size={20} />
                    </Link>
                  </td>
                  <td>
                    <time dateTime={e.starts_at}>
                      {eventDate(e.starts_at, lang, e.timezone, { dateStyle: "medium" })}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <section className={s.empty}>
            <h2 className={s.sectionTitle}>{t.emptyTitle}</h2>
            <p>{t.emptyText}</p>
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
