import { EventNav } from "@/features/events/navigation";

import { notFound } from "next/navigation";
import { BookHeader, Notice } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { InviteTeam, AdjustTeam, TransferTeam } from "@/features/team/forms";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function Team({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const p = await params,
    { lang, event, role, db } = await workspace(p.lang, p.id);
  if (role === "gate") notFound();
  const { data, error } = await db.rpc("team_roster", { e: event.id });
  const so = lang === "so",
    t = copy[lang];
  const roles = {
    gate: so ? "Shaqaalaha albaabka" : "Gate staff",
    inviter: so ? "Casume" : "Family inviter",
    co_organizer: so ? "Qabanqaabiye" : "Co-organizer",
  };
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/team`} />
      <main className={s.frame} id="content" tabIndex={-1}>
        <EventNav lang={lang} role={role} event={event} current="team" />
        <div className={s.topline}>
          <h1 className={s.display}>{t.team}</h1>
          {role === "owner" && <InviteTeam id={event.id} lang={lang} />}
        </div>
        {error ? (
          <Notice error>{t.failed}</Notice>
        ) : !data?.length ? (
          <section className={s.empty}>
            <h2 className={s.sectionTitle}>
              {so ? "Adiga ayaa qabanqaabinaya." : "You’re organizing this event."}
            </h2>
            <p>
              {so
                ? "Casuum qoyskaaga inay kaa caawiyaan."
                : "Family can invite guests. Gate staff can scan passes. A co-organizer can help with both."}
            </p>
          </section>
        ) : (
          <ul className={s.roster}>
            {data.map((m) => (
              <li className={s.row} key={m.member}>
                <div className={s.rowText}>
                  <strong>{m.name}</strong>
                  <small>
                    {roles[m.role]}
                    {!m.active && " · " + (so ? "Xiran" : "Access removed")}
                  </small>
                  {m.role === "inviter" && m.active && m.allowance > 0 && (
                    <progress
                      className={s.allowance}
                      aria-label={so ? "La isticmaalay" : "Places used"}
                      value={m.used}
                      max={m.allowance}
                    />
                  )}
                  {m.role === "inviter" && (
                    <small>
                      {m.allowance.toLocaleString(lang)} {so ? "loo qoondeeyay" : "assigned"} ·{" "}
                      {m.used.toLocaleString(lang)} {so ? "la isticmaalay" : "used"} ·{" "}
                      {(m.active ? Math.max(0, m.allowance - m.used) : 0).toLocaleString(lang)}{" "}
                      {so ? "haray" : "remaining"}
                    </small>
                  )}
                </div>
                {role === "owner" && m.active && (
                  <AdjustTeam
                    lang={lang}
                    id={event.id}
                    member={m.member}
                    inviter={m.role === "inviter"}
                    seats={m.allowance}
                    used={m.used}
                  />
                )}{" "}
                {role === "owner" &&
                  m.active &&
                  m.role === "inviter" &&
                  m.allowance > m.used &&
                  data.some(
                    (other) =>
                      other.active && other.role === "inviter" && other.member !== m.member,
                  ) && (
                    <TransferTeam
                      id={event.id}
                      lang={lang}
                      member={m.member}
                      remaining={m.allowance - m.used}
                      targets={data.filter(
                        (other) =>
                          other.active && other.role === "inviter" && other.member !== m.member,
                      )}
                    />
                  )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
