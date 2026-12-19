import { EventNav } from "@/features/events/navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookHeader, Notice } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { ExtraRequest, GuestForm } from "@/features/guests/guest-form";
import { ShareInvitation } from "@/features/guest-invitation/share";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
import styles from "@/features/guests/guest-list.module.css";

export default async function Guests({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await params;
  const { db, event, role, lang } = await workspace(p.lang, p.id);
  if (!["owner", "inviter", "co_organizer"].includes(role)) notFound();

  const t = copy[lang];
  const so = lang === "so";
  const base = `/${lang}/events/${event.id}`;
  const filters = await searchParams;
  const term = typeof filters.q === "string" ? filters.q.trim().slice(0, 150) : "";
  const page = Math.max(1, Math.min(4001, Math.floor(Number(filters.p) || 1)));
  const reply =
    filters.reply === "accepted" || filters.reply === "declined" || filters.reply === "pending"
      ? filters.reply
      : undefined;
  const recentFirst = filters.sort === "recent";
  const removed = filters.view === "removed";
  const { data, error } = await db.rpc("guest_list", {
    e: event.id,
    search_term: term,
    reply_filter: reply,
    recent_first: recentFirst,
    removed,
    page_start: (page - 1) * 25,
  });

  const href = (n: number, includeRemoved = removed) =>
    "?" +
    new URLSearchParams({
      p: String(n),
      q: term,
      sort: recentFirst ? "recent" : "name",
      reply: reply ?? "",
      view: includeRemoved ? "removed" : "",
    });
  const replies = {
    pending: so ? "Jawaab sugaya" : "Awaiting reply",
    accepted: so ? "Imanaya" : "Coming",
    declined: so ? "Ma imanayo" : "Declined",
  };
  const invitations: Record<string, string> = {
    unissued: so ? "Xiriir lama samayn" : "No link yet",
    opened: so ? "Casuumaadda waa la furay" : "Invitation opened",
    issued: so ? "Xiriir baa la sameeyay" : "Link created",
    revoked: so ? "Xiriirka waa la joojiyay" : "Link revoked",
    unknown: so ? "Xaaladda xiriirka lama hayo" : "Earlier link on file",
  };
  const numbers = new Intl.NumberFormat(lang);
  const summary = await db.rpc("guest_reply_summary", { e: event.id }).single();
  const allowance =
    role === "inviter" ? (await db.rpc("team_roster", { e: event.id })).data?.[0] : undefined;
  const placesLeft = allowance ? Math.max(0, allowance.allowance - allowance.used) : 0;
  const editable = ["published", "draft"].includes(event.state);
  const hasList = Boolean(data?.length || term || reply || recentFirst || page > 1);
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={"events/" + event.id + "/guests"} />
      <main id="content" tabIndex={-1} className={s.frame}>
        <EventNav lang={lang} role={role} event={event} current="guests" />
        <header className={s.topline}>
          <div>
            <h1 className={s.display}>{t.guests}</h1>
            {allowance && (
              <p className={s.muted}>
                {numbers.format(placesLeft)}{" "}
                {so
                  ? "kursi ayaa kuu bannaan"
                  : placesLeft === 1
                    ? "guest place left for you"
                    : "guest places left for you"}
              </p>
            )}
          </div>
          <div className={s.actions}>
            {editable &&
              (allowance && !placesLeft ? (
                <Link className={s.secondary} href={base + "/team"}>
                  {so ? "Eeg xadkaaga" : "View your guest limit"}
                </Link>
              ) : (
                <>
                  <GuestForm
                    id={event.id}
                    lang={lang}
                    remaining={allowance ? placesLeft : undefined}
                  />
                  {event.bulk_import && <GuestForm id={event.id} lang={lang} bulk />}
                </>
              ))}
          </div>
        </header>
        {event.state === "draft" && role !== "inviter" && (
          <p className={s.muted}>
            {so
              ? "Daabac casuumaadda si aad u wadaagto xiriirrada."
              : "Publish your invitation to start sharing guest links."}{" "}
            <Link className={s.quiet} href={base + "/design"}>
              {t.design}
            </Link>
          </p>
        )}
        {!summary.error && !removed && hasList && (
          <section
            aria-label={so ? "Jawaabaha martida" : "Guest replies"}
            className={styles.summary}
          >
            {(["accepted", "declined", "pending"] as const).map((status) => {
              const values = {
                accepted: [summary.data.coming, so ? "imanaya" : "coming"],
                declined: [summary.data.declined, so ? "diiday" : "declined"],
                pending: [summary.data.awaiting, so ? "jawaab sugaya" : "awaiting reply"],
              } as const;
              const [count, label] = values[status];
              return (
                <Link
                  key={status}
                  aria-current={reply === status ? "page" : undefined}
                  href={
                    "?" +
                    new URLSearchParams({
                      q: term,
                      reply: reply === status ? "" : status,
                      sort: recentFirst ? "recent" : "name",
                    })
                  }
                >
                  {numbers.format(count)} {label}
                </Link>
              );
            })}
            {summary.data.requests > 0 && (
              <span>
                {numbers.format(summary.data.requests)}{" "}
                {so
                  ? "codsi dheeraad ah"
                  : summary.data.requests === 1
                    ? "request for extra places"
                    : "requests for extra places"}
              </span>
            )}
          </section>
        )}
        {hasList && (
          <form className={styles.filters} key={[term, reply, recentFirst].join(":")}>
            {removed && <input type="hidden" name="view" value="removed" />}
            <label className={s.field}>
              {so ? "Raadi marti" : "Find a guest"}
              <input
                name="q"
                type="search"
                placeholder={so ? "Magac, xiriir ama koox" : "Name, contact or group"}
                defaultValue={term}
                maxLength={150}
              />
            </label>
            <label className={s.field}>
              {so ? "Jawaab" : "Reply"}
              <select name="reply" defaultValue={reply ?? ""}>
                <option value="">{so ? "Dhammaan" : "All replies"}</option>
                {Object.entries(replies).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              {so ? "Kala saar" : "Sort by"}
              <select name="sort" defaultValue={recentFirst ? "recent" : "name"}>
                <option value="name">{so ? "Magac" : "Name"}</option>
                <option value="recent">{so ? "Ugu dambeeyay" : "Newest first"}</option>
              </select>
            </label>
            <button className={s.secondary}>{so ? "Raadi" : "Search"}</button>
          </form>
        )}
        {(term || reply || recentFirst) && (
          <Link className={s.quiet} href={base + "/guests" + (removed ? "?view=removed" : "")}>
            {so ? "Nadiifi" : "Clear filters"}
          </Link>
        )}
        <nav className={s.tabs} aria-label={so ? "Nooca liiska" : "Guest list view"}>
          <Link href={href(1, false)} aria-current={!removed ? "page" : undefined}>
            {so ? "Martida" : "Active guests"}
          </Link>
          <Link href={href(1, true)} aria-current={removed ? "page" : undefined}>
            {so ? "Martida laga saaray" : "Removed guests"}
          </Link>
        </nav>
        <a className={s.quiet} href={base + "/guests/export"}>
          {so ? "Soo dejiso CSV" : "Download CSV"}
        </a>
        {error ? (
          <Notice error>{t.failed}</Notice>
        ) : data?.length ? (
          <ul>
            {data.slice(0, 25).map((guest) => (
              <li className={styles.guest} key={guest.id}>
                <div className={s.rowText}>
                  <strong>{guest.name}</strong>
                  {(guest.group_name || guest.contact) && (
                    <small>{[guest.group_name, guest.contact].filter(Boolean).join(" · ")}</small>
                  )}
                  <dl className={styles.status} data-reply={guest.reply}>
                    <div>
                      <dt>{so ? "Casuumaad" : "Invitation"}</dt>
                      <dd>
                        {removed
                          ? so
                            ? "Gelitaanku wuu xiran yahay"
                            : "Access closed"
                          : invitations[guest.invitation_status]}
                      </dd>
                    </div>
                    <div>
                      <dt>{so ? "Jawaab" : "Reply"}</dt>
                      <dd>
                        {replies[guest.reply]}
                        {guest.reply === "accepted" && " · " + numbers.format(guest.attending)}
                      </dd>
                    </div>
                    <div>
                      <dt>{so ? "Gelitaan" : "Attendance"}</dt>
                      <dd>
                        {guest.admitted
                          ? numbers.format(guest.admitted) + (so ? " soo galay" : " welcomed")
                          : so
                            ? "Weli ma iman"
                            : "No arrivals"}
                      </dd>
                    </div>
                    <div>
                      <dt>{so ? "La casuumay" : "Invited"}</dt>
                      <dd>{numbers.format(guest.permitted)}</dd>
                    </div>
                  </dl>
                </div>
                {!removed && (
                  <div className={styles.guestActions}>
                    {guest.extra_requested > 0 && role !== "inviter" && (
                      <ExtraRequest
                        id={event.id}
                        lang={lang}
                        guest={guest.id}
                        seats={guest.extra_requested}
                      />
                    )}
                    {event.state === "published" && (
                      <ShareInvitation
                        id={event.id}
                        lang={lang}
                        guest={guest.id}
                        name={guest.name}
                      />
                    )}
                    <GuestForm id={event.id} lang={lang} guest={guest} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <section className={s.empty}>
            <h2 className={s.sectionTitle}>
              {term || reply || page > 1
                ? so
                  ? "Marti lama helin."
                  : "No matching guests."
                : removed
                  ? so
                    ? "Marti lama saarin."
                    : "No removed guests."
                  : so
                    ? "Weli marti ma jirto."
                    : "No guests here yet."}
            </h2>
            {!term && !reply && !removed && editable && page === 1 && (
              <p>
                {so
                  ? "Ku bilow magaca martida iyo tirada dadka."
                  : "Start with a name and the number of people on the invitation."}
              </p>
            )}
          </section>
        )}
        <nav className={s.actions} aria-label={so ? "Bogagga martida" : "Guest list pages"}>
          {page > 1 && (
            <Link className={s.quiet} href={href(page - 1)}>
              {t.previous}
            </Link>
          )}
          {data && data.length > 25 && page < 4001 && (
            <Link className={s.quiet} href={href(page + 1)}>
              {t.next}
            </Link>
          )}
        </nav>
      </main>
    </>
  );
}
