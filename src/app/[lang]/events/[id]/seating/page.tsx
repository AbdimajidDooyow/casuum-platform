import { EventNav } from "@/features/events/navigation";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { BookHeader, Notice } from "@/components/event-book";
import { SubmitButton } from "@/components/action-dialog";
import { workspace } from "@/features/events/workspace";
import { database } from "@/lib/supabase/server";
import { copy } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
import styles from "./seating.module.css";

const tableFields = z.object({
  name: z.string().trim().min(1).max(100),
  count: z.coerce.number().int().min(1).max(1000),
  section: z.string().trim().max(100),
});

export default async function Seating({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<{ q?: string; p?: string; saved?: string; tables?: string }>;
}) {
  const p = await params,
    { db, lang, event, role } = await workspace(p.lang, p.id);
  if (!event.seating || !["owner", "co_organizer"].includes(role)) notFound();
  const so = lang === "so",
    t = copy[lang],
    q = await searchParams;
  const page = Math.max(1, Math.min(2000, Math.floor(Number(q.p) || 1)));
  const term = String(q.q || "")
      .trim()
      .slice(0, 150),
    tableTerm = String(q.tables || "")
      .trim()
      .slice(0, 150);
  const base = `/${lang}/events/${event.id}`;
  const [tables, guests] = await Promise.all([
    db.rpc("table_overview", { e: event.id, term: tableTerm }),
    db.rpc("seating_list", { e: event.id, term, page_start: (page - 1) * 50 }),
  ]);
  async function save(form: FormData) {
    "use server";
    const client = await database();
    const operation = form.get("op"),
      tableId = z.uuid().safeParse(form.get("id"));
    let result = "no";
    if (operation === "create" || operation === "edit") {
      const fields = tableFields.safeParse(Object.fromEntries(form));
      if (fields.success && (operation === "create" || tableId.success)) {
        const { name, count, section } = fields.data;
        const { error } = await client.rpc("save_seating_table", {
          e: event.id,
          table_name: name,
          seat_count: count,
          group_label: section,
          table_id: tableId.data,
        });
        result = error?.message === "table_full" ? "full" : error ? "no" : "yes";
      }
    } else if (operation === "remove" && tableId.success) {
      const { error } = await client.rpc("remove_seating_table", {
        e: event.id,
        table_id: tableId.data,
      });
      result = error?.message === "table_in_use" ? "occupied" : error ? "no" : "yes";
    } else if (operation === "assign") {
      const guest = z.uuid().safeParse(form.get("guest")),
        table = z.union([z.uuid(), z.literal("")]).safeParse(form.get("table"));
      if (guest.success && table.success) {
        const { error } = await client.rpc("assign_table", {
          e: event.id,
          g: guest.data,
          t: table.data || undefined,
        });
        result = error?.message === "table_full" ? "full" : error ? "no" : "yes";
      }
    }
    redirect(
      base +
        "/seating?" +
        new URLSearchParams({ q: term, p: String(page), tables: tableTerm, saved: result }),
    );
  }
  const next = (n: number) =>
    "?" + new URLSearchParams({ q: term, p: String(n), tables: tableTerm });
  const noTable = so ? "Miis la’aan" : "No table";
  const notice =
    q.saved === "yes"
      ? t.updated
      : q.saved === "full"
        ? so
          ? "Miisku ma hayo kuraas ku filan."
          : "That table doesn’t have enough free seats."
        : q.saved === "occupied"
          ? so
            ? "Marka hore martida ka wareeji miiska."
            : "Move everyone off the table before removing it."
          : t.failed;
  function fields(table?: NonNullable<typeof tables.data>[number]) {
    return (
      <>
        <label className={s.field}>
          {so ? "Magaca miiska" : "Table name"}
          <input required name="name" maxLength={100} defaultValue={table?.name} />
        </label>
        <label className={s.field}>
          {so ? "Kuraas" : "Seats"}
          <input
            required
            type="number"
            min={1}
            max={1000}
            name="count"
            defaultValue={table?.seats}
          />
        </label>
        <label className={s.field}>
          {so ? "Qaybta (ikhtiyaari)" : "Section (optional)"}
          <input name="section" maxLength={100} defaultValue={table?.section} />
        </label>
      </>
    );
  }
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={`events/${event.id}/seating`} />
      <main id="content" tabIndex={-1} className={s.frame}>
        <EventNav lang={lang} role={role} event={event} current="seating" />
        <header className={s.topline}>
          <h1 className={s.display}>{so ? "Fadhiga" : "Seating"}</h1>
          <div className={s.actions}>
            <a className={s.quiet} href="#assignments">
              {so ? "Booska martida" : "Assign guests"} ↓
            </a>
            <a
              className={s.quiet}
              href={base + "/seating/export?" + new URLSearchParams({ q: term })}
            >
              {so ? "Soo dejiso CSV" : "Download seating list"}
            </a>
          </div>
        </header>
        {q.saved && <Notice error={q.saved !== "yes"}>{notice}</Notice>}
        {tables.error || guests.error ? (
          <Notice error>{t.failed}</Notice>
        ) : (
          <>
            <section className={styles.section}>
              <h2 className={s.sectionTitle}>{so ? "Miisaska" : "Tables"}</h2>
              <details>
                <summary className={s.secondary}>{so ? "Ku dar miis" : "Add a table"}</summary>
                <form className={styles.fields} action={save}>
                  <input type="hidden" name="op" value="create" />
                  {fields()}
                  <SubmitButton>{t.save}</SubmitButton>
                </form>
              </details>
              {tables.data.length > 0 || tableTerm ? (
                <form className={styles.fields}>
                  <input name="q" type="hidden" value={term} />
                  <label className={s.field}>
                    {so ? "Raadi miis ama qayb" : "Find tables by name or section"}
                    <input name="tables" maxLength={150} defaultValue={tableTerm} />
                  </label>
                  <button className={s.secondary}>{so ? "Raadi miisaska" : "Find tables"}</button>
                </form>
              ) : (
                <p className={s.muted}>
                  {so
                    ? "Ku dar miis si aad martida u fariisiso."
                    : "Add a table when you’re ready to assign seats."}
                </p>
              )}
              <ul>
                {tables.data.map((table) => (
                  <li className={styles.table} key={table.id}>
                    <details>
                      <summary className={s.quiet}>
                        <progress
                          value={table.assigned}
                          max={table.seats}
                          aria-label={table.name}
                        />
                        {table.name}
                        {table.section && " · " + table.section} · {table.assigned}/{table.seats}{" "}
                        {so ? "kuraas" : "seats assigned"}
                      </summary>
                      <form className={styles.fields} action={save}>
                        <input type="hidden" name="op" value="edit" />
                        <input type="hidden" name="id" value={table.id} />
                        {fields(table)}
                        <SubmitButton>{t.save}</SubmitButton>
                      </form>
                      {!table.assigned && (
                        <form action={save}>
                          <input type="hidden" name="op" value="remove" />
                          <input type="hidden" name="id" value={table.id} />
                          <button className={s.quiet}>
                            {so ? "Ka saar miiska" : "Remove empty table"}
                          </button>
                        </form>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            </section>
            <section id="assignments" className={styles.section}>
              <h2 className={s.sectionTitle}>{so ? "Booska martida" : "Guest assignments"}</h2>
              <form className={styles.fields}>
                <input name="tables" type="hidden" value={tableTerm} />
                <label className={s.field}>
                  {so ? "Raadi marti ama miis" : "Find guest or table"}
                  <input name="q" defaultValue={term} maxLength={150} />
                </label>
                <button className={s.secondary}>{so ? "Raadi" : "Search"}</button>
              </form>
              {guests.data.length ? (
                <ul>
                  {guests.data.slice(0, 50).map((guest) => (
                    <li className={styles.assignment} key={guest.guest_id}>
                      <span className={s.rowText}>
                        <strong>{guest.guest_name}</strong>
                        <small>
                          {guest.places} · {guest.table_name || noTable}
                        </small>
                      </span>
                      {(tables.data.length > 0 || guest.table_id) && (
                        <form action={save} className={styles.fields}>
                          <input type="hidden" name="op" value="assign" />
                          <input type="hidden" name="guest" value={guest.guest_id} />
                          <select
                            className={s.input}
                            name="table"
                            aria-label={guest.guest_name}
                            defaultValue={guest.table_id || ""}
                          >
                            <option value="">{noTable}</option>
                            {guest.table_id &&
                              !tables.data.some((table) => table.id === guest.table_id) && (
                                <option value={guest.table_id}>{guest.table_name}</option>
                              )}
                            {tables.data.map((table) => (
                              <option
                                key={table.id}
                                value={table.id}
                                disabled={
                                  table.id !== guest.table_id &&
                                  table.seats - table.assigned < guest.places
                                }
                              >
                                {table.name} · {table.seats}
                              </option>
                            ))}
                          </select>
                          <SubmitButton>{t.save}</SubmitButton>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={s.empty}>{so ? "Marti lama helin." : "No guests found."}</p>
              )}
              <nav className={s.actions} aria-label={so ? "Bogagga martida" : "Guest pages"}>
                {page > 1 && (
                  <Link className={s.quiet} href={next(page - 1)}>
                    {t.previous}
                  </Link>
                )}
                {guests.data.length > 50 && page < 2000 && (
                  <Link className={s.quiet} href={next(page + 1)}>
                    {t.next}
                  </Link>
                )}
              </nav>
            </section>
          </>
        )}
      </main>
    </>
  );
}
