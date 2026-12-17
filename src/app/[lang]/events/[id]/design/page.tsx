import Link from "next/link";
import { notFound } from "next/navigation";
import { BookHeader } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { templates, readDesign } from "@/features/invitations/catalog";
import { Studio } from "@/features/invitations/studio";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";

export default async function DesignPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const p = await params;
  const { db, event, role, lang } = await workspace(p.lang, p.id);
  if (role !== "owner" && role !== "co_organizer") notFound();
  const { data, error } = await db
    .from("invitation_versions")
    .select("template_key,design,template_version")
    .eq("event_id", event.id)
    .eq("published", false)
    .maybeSingle();
  if (error) throw Error("Invitation unavailable");
  const availability = await db
    .from("template_availability")
    .select("template_key")
    .eq("enabled", false);
  if (availability.error) throw Error("Templates unavailable");
  const paused = availability.data.map((r) => r.template_key);
  const template = data
    ? templates.find((t) => t.key === data.template_key && data.template_version === 1)
    : (templates.find((t) => t.occasion === event.occasion && !paused.includes(t.key)) ??
      templates.find((t) => !paused.includes(t.key)));
  if (data && !template) throw Error("Template unavailable");
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/design`} />
      <main id="content" tabIndex={-1} className={s.frame}>
        <Link className={s.quiet} href={`/${lang}/events/${event.id}`}>
          {event.title}
        </Link>
        <h1 className={s.display}>{copy[lang].design}</h1>
        {template ? (
          <Studio
            id={event.id}
            locale={lang}
            event={{
              title: event.title,
              starts_at: event.starts_at,
              timezone: event.timezone,
              venue: event.venue,
              locale: event.locale === "so" ? "so" : "en",
            }}
            paused={paused}
            initialTemplate={template.key}
            initialDesign={readDesign(data?.design ?? {})}
            editable={event.state === "draft" || event.state === "published"}
          />
        ) : (
          <p className={s.intro}>
            {lang === "so"
              ? "Hadda naqshad lama heli karo. Mar kale isku day."
              : "No designs are available right now. Please try again later."}
          </p>
        )}
      </main>
    </>
  );
}
