import { EventNav } from "@/features/events/navigation";

import { BookHeader } from "@/components/event-book";
import { EventUpdates } from "@/features/events/event-updates";
import { getReport, metricNames, reportDays, reportText } from "@/features/reports/report";
import s from "@/components/event-book.module.css";

export default async function Report({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const p = await params,
    { stats, details, event, lang, role } = await getReport(p.lang, p.id);
  const base = `/${lang}/events/${event.id}`,
    name = metricNames[lang],
    t = reportText[lang];
  const number = new Intl.NumberFormat(lang),
    date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  const days = reportDays(details);
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/report`} />
      <main id="content" tabIndex={-1} className={s.frame}>
        <EventNav lang={lang} role={role} event={event} current="report" />
        <header className={s.topline}>
          <h1 className={s.display}>{t.title}</h1>
          <a className={s.quiet} href={base + "/report/export"}>
            {t.download}
          </a>
        </header>
        <dl className={s.metrics}>
          {Object.entries(stats).map(([k, v]) => (
            <div key={k}>
              <dt>{name[k as keyof typeof stats]}</dt>
              <dd>{number.format(v)}</dd>
            </div>
          ))}
        </dl>
        <details>
          <summary className={s.quiet}>
            {lang === "so" ? "Sida loo tiriyo" : "How counts work"}
          </summary>
          <p className={s.intro}>{t.scope}</p>
        </details>
        <section className={s.empty}>
          <h2 className={s.sectionTitle}>{t.byInviter}</h2>
          {details.inviters.length ? (
            <div style={{ overflowX: "auto" }} role="region" tabIndex={0} aria-label={t.byInviter}>
              <table className={s.dataTable}>
                <thead>
                  <tr>
                    {[t.inviter, name.invited, name.confirmed, name.admitted].map((label) => (
                      <th scope="col" key={label}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {details.inviters.map((row) => (
                    <tr key={row.inviter_id || "organizers"}>
                      <th scope="row">{row.name || t.organizer}</th>
                      <td>{number.format(row.invited)}</td>
                      <td>{number.format(row.confirmed)}</td>
                      <td>{number.format(row.admitted)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>{t.noGuests}</p>
          )}
        </section>
        <section className={s.empty}>
          <h2 className={s.sectionTitle}>{t.trends}</h2>
          {days.length ? (
            <>
              <p className={s.intro}>{t.history}</p>
              <div style={{ overflowX: "auto" }} tabIndex={0} aria-label={t.trends} role="region">
                <table className={s.dataTable}>
                  <thead>
                    <tr>
                      {[t.date, t.accepted, t.declined, t.arrived, t.corrected].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((row) => (
                      <tr key={row.day}>
                        <th scope="row">{date.format(new Date(row.day + "T12:00:00Z"))}</th>
                        <td>{number.format(row.accepted)}</td>
                        <td>{number.format(row.declined)}</td>
                        <td>{number.format(row.arrivals)}</td>
                        <td>{number.format(row.corrected)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p>{t.noHistory}</p>
          )}
        </section>
        <EventUpdates id={event.id} lang={lang} />
      </main>
    </>
  );
}
