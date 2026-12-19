import { EventNav } from "@/features/events/navigation";
import { EventUpdates } from "@/features/events/event-updates";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookHeader, Notice } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { copy, eventDate } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
const labels: Record<string, [string, string]> = {
  guest_welcomed: ["Guest welcomed", "Marti waa la soo dhoweeyay"],
  admission_corrected: ["Admission corrected", "Gelitaanka waa la saxay"],
  table_created: ["Table added", "Miis baa lagu daray"],
  table_updated: ["Table updated", "Miiska waa la beddelay"],
  table_removed: ["Table removed", "Miis baa laga saaray"],
  guest_seated: ["Seat assigned", "Kursi baa loo qoondeeyay"],
  guest_unseated: ["Seat assignment removed", "Kursiga waa laga qaaday"],
  guest_edited: ["Guest details updated", "Xogta martida waa la beddelay"],
  invitation_opened: ["Invitation opened", "Casuumaad la furay"],
  allowance_transferred: ["Unused places moved", "Kuraas bannaan la wareejiyay"],
  team_access_removed: ["Team access removed", "Gelitaanka kooxda waa la joojiyay"],
  extra_places_approved: ["Extra places approved", "Kuraas dheeraad ah waa la oggolaaday"],
  extra_places_declined: ["Extra places declined", "Kuraas dheeraad ah waa la diiday"],
  event_created: ["Event created", "Munaasabad la abuuray"],
  team_updated: ["Team access changed", "Kooxda waa la beddelay"],
  guest_added: ["Guest added", "Marti lagu daray"],
  guest_revoked: ["Guest removed", "Marti laga saaray"],
  link_issued: ["Invitation link created", "Xiriir la abuuray"],
  link_revoked: ["Invitation link revoked", "Xiriir la joojiyay"],
  guests_imported: ["Guests added", "Marti lagu daray"],
  member_joined: ["A team member joined", "Xubin ayaa ku biirtay"],
  invitation_published: ["Invitation published", "Casuumaad la daabacay"],
  receipt_withdrawn: ["Receipt withdrawn", "Tixraac lagala noqday"],
  event_archived: ["Event archived", "Munaasabad la kaydiyay"],
  event_draft: ["Event returned to draft", "Munaasabad qabyo lagu celiyay"],
  payment_approved: ["Payment approved", "Lacag la ansixiyay"],
  payment_successful: ["Test payment successful", "Tijaabada lacagta waa lagu guulaystay"],
  payment_failed: ["Test payment failed", "Tijaabada lacagta way fashilantay"],
  payment_canceled: ["Test payment canceled", "Tijaabada lacagta waa la joojiyay"],
  payment_rejected: ["Payment declined", "Lacag la diiday"],
};
export default async function Activity({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const p = await params,
    { event, role, db, lang } = await workspace(p.lang, p.id);
  if (!["owner", "co_organizer"].includes(role)) notFound();
  const n = Math.max(1, Math.min(10000, Math.floor(Number((await searchParams).p)) || 1)),
    so = lang === "so",
    t = copy[lang];
  const { data, error } = await db
    .from("activity")
    .select("id,action,created_at")
    .eq("event_id", event.id)
    .order("id", { ascending: false })
    .range((n - 1) * 30, n * 30);
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/activity`} />
      <main id="content" tabIndex={-1} className={s.formPage}>
        <EventNav lang={lang} role={role} event={event} current="activity" />
        <h1 className={s.heading}>{so ? "Wararka munaasabadda" : "Event activity"}</h1>
        {error ? (
          <Notice error>{t.failed}</Notice>
        ) : (
          <ol>
            {data?.slice(0, 30).map((r) => (
              <li className={s.row} key={r.id}>
                <div className={s.rowText}>
                  <strong>
                    {labels[r.action]?.[so ? 1 : 0] ||
                      (r.action.startsWith("event_")
                        ? t.state[r.action.slice(6) as keyof typeof t.state]
                        : null) ||
                      (so ? "Munaasabadda waa la cusbooneysiiyay" : "Event updated")}
                  </strong>
                  <small>
                    {eventDate(r.created_at, lang, event.timezone, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className={s.actions}>
          {n > 1 && <Link href={"?p=" + (n - 1)}>{t.previous}</Link>}
          {data && data.length > 30 && <Link href={"?p=" + (n + 1)}>{t.next}</Link>}
        </div>
        <EventUpdates id={event.id} lang={lang} />
      </main>
    </>
  );
}
