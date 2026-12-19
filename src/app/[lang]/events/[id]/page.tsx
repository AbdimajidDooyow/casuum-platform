import Link from "next/link";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { EventTools } from "@/features/events/navigation";
import { Invitation } from "@/features/invitations/invitation";
import { createBoard } from "@/features/invitations/compositions";
import { photoUrl } from "@/features/invitations/document";
import { templates, readDesign } from "@/features/invitations/catalog";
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
  const [report, attention, edition] = managesDesign
    ? await Promise.all([
        db.rpc("event_report", { e: e.id }),
        db.rpc("event_attention", { e: e.id }).single(),
        db
          .from("invitation_versions")
          .select("template_key,design")
          .eq("event_id", e.id)
          .eq("published", false)
          .maybeSingle(),
      ])
    : [null, null, null];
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
  const template =
    templates.find((item) => item.key === edition?.data?.template_key) ??
    templates.find((item) => item.occasion === e.occasion);
  const design = readDesign(edition?.data?.design ?? {});
  if (!edition?.data && template) design.board = { ...createBoard(template), occasion: e.occasion };
  const next =
    role === "gate"
      ? "entry"
      : role === "inviter"
        ? "guests"
        : managesDesign
          ? e.state === "draft"
            ? "design"
            : e.state === "published"
              ? "guests"
              : "report"
          : null;
  const title =
    next === "entry"
      ? t.entry
      : next === "guests"
        ? t.guests
        : next === "design"
          ? t.design
          : so
            ? "Warbixinta"
            : "Event report";
  return (
    <>
      <BookHeader locale={lang} switchPath={"events/" + e.id} workspace />
      <main id="content" tabIndex={-1} className={s.frame}>
        <Link className={s.quiet} href={`/${lang}/events`}>
          <ArrowLeft size={17} aria-hidden />
          {t.events}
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
            {role === "inviter" && (
              <h2 className={s.sectionTitle}>{so ? "Martidaada casuum" : "Invite your guests"}</h2>
            )}
            {next && (
              <Link className={s.primary} href={base + "/" + next}>
                {title}
                <ArrowRight aria-hidden />
              </Link>
            )}
          </div>
          {managesDesign && template ? (
            <div className={s.sample} aria-hidden="true">
              <Invitation
                event={{
                  title: e.title,
                  starts_at: e.starts_at,
                  timezone: e.timezone,
                  venue: e.venue,
                  locale: e.locale === "so" ? "so" : "en",
                }}
                template={template}
                photos={design.gallery?.map((path) => photoUrl(lang, e.id, path))}
                design={design}
                photo={
                  design.asset
                    ? `/${lang}/events/${e.id}/design/photo/${encodeURIComponent(design.asset.split("/").pop()!)}`
                    : undefined
                }
              />
            </div>
          ) : (
            <div className={s.calendar} aria-hidden="true">
              <span>{eventDate(e.starts_at, lang, e.timezone, { month: "long" })}</span>
              <b>{eventDate(e.starts_at, lang, e.timezone, { day: "numeric" })}</b>
            </div>
          )}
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
        <EventTools role={role} lang={lang} event={e} omit={next ?? undefined} />
      </main>
    </>
  );
}
