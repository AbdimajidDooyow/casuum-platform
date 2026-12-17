import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BookHeader } from "@/components/event-book";
import { copy, eventDate } from "@/i18n/locale";
import { workspace } from "@/features/events/workspace";
import s from "@/components/event-book.module.css";
export default async function EventPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const p = await params;
  const { db, event: e, role, lang } = await workspace(p.lang, p.id);
  const base = `/${lang}/events/${e.id}`,
    t = copy[lang],
    so = lang === "so";
  const managesDesign = role === "owner" || role === "co_organizer";
  const [report, attention] = managesDesign
    ? await Promise.all([
        db.rpc("event_report", { e: e.id }),
        db.rpc("event_attention", { e: e.id }).single(),
      ])
    : [null, null];
  const info = report?.data;
  const stats = info && typeof info === "object" && !Array.isArray(info) ? info : null;
  const requests = attention?.data?.extra_requests
    ? await db
        .from("guests")
        .select("id,name")
        .eq("event_id", e.id)
        .is("revoked_at", null)
        .gt("extra_requested", 0)
        .order("replied_at", { ascending: false })
        .limit(3)
    : null;
  const sections = [
    ...(role === "gate" || managesDesign ? [["entry", t.entry]] : []),
    ...(managesDesign
      ? [
          ["guests", t.guests],
          ["team", t.team],
        ]
      : role === "inviter"
        ? [["team", t.team]]
        : []),
    ...(managesDesign
      ? [
          ["design", t.design],
          ...(e.seating ? [["seating", so ? "Fadhiga" : "Seating"]] : []),
          ["report", so ? "Warbixinta" : "Event report"],
          ["activity", so ? "Wararka" : "Event activity"],
        ]
      : []),
    ...(role === "owner"
      ? [
          ["edit", t.details],
          ["billing", so ? "Xirmada" : "Event package"],
        ]
      : []),
  ];
  return (
    <>
      <BookHeader locale={lang} switchPath={"events/" + e.id} workspace />
      <main id="content" tabIndex={-1} className={s.frame}>
        <Link className={s.quiet} href={`/${lang}/events`}>
          ← {t.events}
        </Link>
        <header className={s.eventHead}>
          <div>
            <p className={s.eyebrow}>
              {t.kinds[e.occasion]} · {t.state[e.state]}
            </p>
            <h1 className={s.display}>{e.title}</h1>
            <p className={s.intro}>
              {eventDate(e.starts_at, lang, e.timezone, { dateStyle: "full", timeStyle: "short" })}
              {e.venue && " · " + e.venue}
            </p>
          </div>
          <div className={s.calendar} aria-hidden="true">
            <span>{eventDate(e.starts_at, lang, e.timezone, { month: "long" })}</span>
            <b>{eventDate(e.starts_at, lang, e.timezone, { day: "numeric" })}</b>
          </div>
        </header>
        {stats && (
          <dl className={s.metrics}>
            {[
              ["invited", so ? "La casuumay" : "Invited"],
              ["confirmed", so ? "Xaqiijiyay" : "Confirmed"],
              ["admitted", so ? "Soo galay" : "Welcomed"],
            ].map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{Number(stats[key]).toLocaleString(lang)}</dd>
              </div>
            ))}
          </dl>
        )}
        {managesDesign && e.state === "draft" && (
          <section className={s.empty}>
            <h2 className={s.sectionTitle}>
              {so ? "Diyaari casuumaaddaada" : "Prepare your invitation"}
            </h2>
            <p>
              {so
                ? "Dooro naqshad oo ku dar farriin martidaada."
                : "Choose a design and add a message for your guests."}
            </p>
            <Link className={s.primary} href={base + "/design"}>
              {t.design}
            </Link>
          </section>
        )}
        {role === "inviter" && (
          <section className={s.empty}>
            <h2 className={s.sectionTitle}>{so ? "Martidaada casuum" : "Invite your guests"}</h2>
            <p>
              {so
                ? "Ku dar martidaada oo la wadaag casuumaaddooda."
                : "Add your guests and share their personal invitations."}
            </p>
            <Link className={s.primary} href={base + "/guests"}>
              {t.guests}
            </Link>
          </section>
        )}
        {attention?.data &&
          (attention.data.extra_requests > 0 || attention.data.unseated_groups > 0) && (
            <section
              className={s.empty}
              aria-label={so ? "Waxyaabaha u baahan fiiro" : "Needs attention"}
            >
              <h2 className={s.sectionTitle}>
                {so ? "Waxyaabaha u baahan fiiro" : "Needs attention"}
              </h2>
              {attention.data.extra_requests > 0 && (
                <p>
                  {attention.data.extra_requests.toLocaleString(lang)}{" "}
                  {so ? "codsi kuraas dheeraad ah" : "extra-place requests"}
                  {requests?.data?.map((request) => (
                    <Link
                      className={s.quiet}
                      key={request.id}
                      href={base + "/guests?" + new URLSearchParams({ q: request.name })}
                    >
                      {request.name}
                    </Link>
                  ))}
                </p>
              )}
              {attention.data.unseated_groups > 0 && (
                <p>
                  <Link className={s.quiet} href={base + "/seating"}>
                    {attention.data.unseated_groups.toLocaleString(lang)}{" "}
                    {so ? "kooxood ayaan miis loo qoondeyn" : "guest groups still need a table"}
                  </Link>
                </p>
              )}
            </section>
          )}
        <nav className={s.chapters} aria-label={t.details}>
          {sections
            .filter(([path]) => path !== "design" || e.state !== "draft")
            .map(([path, label]) => (
              <Link key={path} href={base + "/" + path}>
                <span>{label}</span>
                <ArrowUpRight size={19} />
              </Link>
            ))}
        </nav>
      </main>
    </>
  );
}
