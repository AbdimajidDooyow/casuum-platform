import { EventUpdates } from "@/features/events/event-updates";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookHeader } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { Gate } from "@/features/admission/gate";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function Entry({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const p = await params,
    { db, lang, event, role } = await workspace(p.lang, p.id);
  if (!["gate", "owner", "co_organizer"].includes(role)) notFound();
  const { data, error } = await db.rpc("gate_totals", { e: event.id }).single();
  if (error) throw Error("Attendance unavailable");
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/entry`} />
      <main id="content" tabIndex={-1} className={s.frame}>
        <Link className={s.quiet} href={`/${lang}/events/${event.id}`}>
          {event.title}
        </Link>
        <h1 className={s.display}>{copy[lang].entry}</h1>
        <Gate
          lang={lang}
          id={event.id}
          owner={role === "owner"}
          welcomed={data.welcomed}
          remaining={data.remaining}
          open={event.state === "published"}
        />
        <EventUpdates id={event.id} lang={lang} />
      </main>
    </>
  );
}
