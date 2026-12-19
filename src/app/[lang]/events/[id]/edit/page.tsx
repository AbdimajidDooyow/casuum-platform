import { EventNav } from "@/features/events/navigation";
import { notFound, redirect } from "next/navigation";
import { BookHeader } from "@/components/event-book";
import { EventForm } from "@/features/events/event-form";
import { workspace } from "@/features/events/workspace";
import { database } from "@/lib/supabase/server";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function EditEvent({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const p = await params;
  const { event: e, role, lang } = await workspace(p.lang, p.id);
  if (role !== "owner") notFound();
  const [date, time] = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: e.timezone,
  })
    .format(new Date(e.starts_at))
    .split(" ");
  async function state(form: FormData) {
    "use server";
    const db = await database();
    const value = String(form.get("state"));
    if (!["draft", "completed", "canceled", "archived"].includes(value)) return;
    const { error } = await db.rpc("change_event_state", {
      e: p.id,
      new_state: value as "draft" | "completed" | "canceled" | "archived",
    });
    if (error) throw Error("Status unavailable");
    redirect("/" + lang + "/events/" + p.id);
  }
  return (
    <>
      <BookHeader locale={lang} switchPath={"events/" + e.id + "/edit"} workspace />
      <EventForm
        navigation={<EventNav role={role} lang={lang} event={e} current="edit" />}
        locale={lang}
        id={e.id}
        max={e.entitlement_limit}
        initial={{
          title: e.title,
          occasion: e.occasion,
          date,
          time,
          zone: e.timezone,
          capacity: e.capacity,
          venue: e.venue,
          deadline: e.reply_deadline
            ? new Intl.DateTimeFormat("sv-SE", {
                timeZone: e.timezone,
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
              })
                .format(new Date(e.reply_deadline))
                .replace(" ", "T")
            : undefined,
        }}
      />
      <section className={s.formPage}>
        <details>
          <summary className={s.quiet}>
            {lang === "en" ? "Change event status" : "Beddel xaaladda munaasabadda"}
          </summary>
          <form className={s.form} action={state}>
            <label className={s.field}>
              {lang === "en" ? "Event status" : "Xaaladda"}
              <select name="state" defaultValue={e.state === "published" ? "completed" : e.state}>
                {(["draft", "completed", "canceled", "archived"] as const).map((k) => (
                  <option value={k} key={k}>
                    {copy[lang].state[k]}
                  </option>
                ))}
              </select>
            </label>
            <button className={s.secondary}>{copy[lang].save}</button>
          </form>
        </details>
      </section>
    </>
  );
}
