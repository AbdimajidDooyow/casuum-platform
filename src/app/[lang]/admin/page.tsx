import { Disclosure } from "@/components/disclosure";
import { ChevronDown } from "lucide-react";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { database } from "@/lib/supabase/server";
import { isLocale, copy } from "@/i18n/locale";
import { BookHeader, Notice } from "@/components/event-book";
import { applyAdminChange } from "@/features/admin/actions";
import { designs, packages } from "@/features/admin/catalog";
import { events, people, support, audit } from "@/features/admin/directory";
import { payments } from "@/features/admin/payments";
import s from "@/components/event-book.module.css";
import styles from "@/features/admin/admin.module.css";

const views = { payments, packages, support, events, users: people, templates: designs, audit };
type Query = { tab?: string; p?: string; result?: string; q?: string; open?: string };

export default async function Admin({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Query>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const so = lang === "so",
    t = copy[lang],
    db = await database();
  if (!(await db.rpc("platform_access")).data) notFound();
  const tabs = {
    payments: so ? "Lacagaha" : "Payments",
    packages: so ? "Xirmooyinka" : "Packages",
    support: so ? "Taageero" : "Support",
    events: so ? "Munaasabadaha" : "Events",
    users: so ? "Dadka" : "People",
    templates: so ? "Naqshadaha" : "Templates",
    audit: so ? "Diiwaanka" : "Audit history",
  };
  const q = await searchParams,
    tab =
      typeof q.tab === "string" && Object.hasOwn(views, q.tab)
        ? (q.tab as keyof typeof views)
        : "payments";
  const page = Math.max(1, Math.min(3334, Math.floor(Number(q.p) || 1))),
    start = (page - 1) * 30;
  const term = typeof q.q === "string" ? q.q.trim().slice(0, 150) : "",
    openOnly = q.open === "1";
  const filters = { tab, q: term, open: openOnly ? "1" : "0" };
  async function act(form: FormData) {
    "use server";
    const result = await applyAdminChange(form);
    redirect("/" + lang + "/admin?" + new URLSearchParams({ ...filters, p: String(page), result }));
  }
  const [{ rows, more }, queue] = await Promise.all([
    views[tab]({ db, lang, start, term, openOnly, act }),
    db.rpc("admin_queue").single(),
  ]);
  const search =
    tab === "users"
      ? so
        ? "Magac ama iimayl"
        : "Name or email"
      : tab === "events"
        ? so
          ? "Munaasabad ama iimayl"
          : "Event or owner email"
        : tab === "payments"
          ? so
            ? "Tixraaca"
            : "Payment reference"
          : tab === "templates"
            ? so
              ? "Magac, qaab ama munaasabad"
              : "Name, style or occasion"
            : "";
  const href = (n: number) => "?" + new URLSearchParams({ ...filters, p: String(n) });
  const messages: Record<string, string> = {
    ok: t.updated,
    invalid: t.invalid,
    price: so
      ? "Geli qiime sax ah."
      : "Use a positive price. Enter whole shillings for SOS and up to two decimal places for other currencies.",
    stale: so
      ? "Xirmadu way is beddeshay. Mar kale hubi."
      : "This package changed. Review its latest terms and try again.",
    closed: so
      ? "Hubi xaaladda munaasabadda."
      : "Check the event status and current package before approving.",
  };
  const navigation = (
    <nav key={tab} className={styles.nav} aria-label={so ? "Maamulka" : "Administration"}>
      {Object.entries(tabs).map(([key, name]) => (
        <Link aria-current={key === tab ? "page" : undefined} key={key} href={"?tab=" + key}>
          {name}
          {queue.data && (key === "support" || key === "payments") && (
            <small
              title={
                key === "payments"
                  ? so
                    ? "Hubin sugaya"
                    : "Needs review"
                  : so
                    ? "Jawaab sugaya"
                    : "Needs a reply"
              }
            >
              {Number(
                key === "payments" ? queue.data.receipts : queue.data.requests,
              ).toLocaleString(lang)}
            </small>
          )}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <BookHeader locale={lang} switchPath={"admin" + href(page)} workspace />
      <main id="content" tabIndex={-1} className={s.frame + " " + styles.workspace}>
        <h1 className={s.heading}>{so ? "Maamulka Casuum" : "Casuum administration"}</h1>
        <div className={styles.layout}>
          <div className={styles.sidebar}>{navigation}</div>
          <Disclosure key={tab} className={styles.sectionPicker}>
            <summary>
              {so ? "Qaybta" : "Section"}
              <strong>{tabs[tab]}</strong>
              <ChevronDown size={18} aria-hidden />
            </summary>
            {navigation}
          </Disclosure>
          <section className={styles.content} key={randomUUID()}>
            <h2 className={s.sectionTitle}>{tabs[tab]}</h2>
            {q.result && (
              <Notice error={q.result !== "ok"}>
                {Object.hasOwn(messages, q.result) ? messages[q.result] : t.failed}
              </Notice>
            )}
            {tab === "templates" && (
              <p className={s.muted}>
                {so
                  ? "Hakadku ma beddelayo casuumaadaha la daabacay."
                  : "Pausing a design leaves published invitations intact."}
              </p>
            )}
            {(search || tab === "support") && (
              <form className={styles.filters}>
                <input type="hidden" name="tab" value={tab} />
                {search && (
                  <label className={s.field}>
                    {search}
                    <input name="q" type="search" defaultValue={term} maxLength={150} />
                  </label>
                )}
                {(tab === "support" || tab === "payments") && (
                  <label className={s.field}>
                    {so ? "Muuji" : "Show"}
                    <select name="open" defaultValue={filters.open}>
                      <option value="0">{so ? "Dhammaan" : "All records"}</option>
                      <option value="1">
                        {tab === "payments"
                          ? so
                            ? "Hubin sugaya"
                            : "Needs review"
                          : so
                            ? "Jawaab sugaya"
                            : "Needs a reply"}{" "}
                        {queue.data &&
                          "(" +
                            Number(
                              tab === "payments" ? queue.data.receipts : queue.data.requests,
                            ).toLocaleString(lang) +
                            ")"}
                      </option>
                    </select>
                  </label>
                )}
                <button className={s.secondary}>{so ? "Raadi" : "Search"}</button>
                {(term || openOnly) && (
                  <Link className={s.quiet} href={"?tab=" + tab}>
                    {so ? "Nadiifi" : "Clear filters"}
                  </Link>
                )}
              </form>
            )}
            {rows.length ? (
              <ul className={styles.list}>{rows}</ul>
            ) : (
              <p className={s.empty}>
                {so ? "Wax diiwaan ah lama helin." : "No matching records."}
              </p>
            )}
            <div className={s.actions}>
              {page > 1 && (
                <Link className={s.quiet} href={href(page - 1)}>
                  {t.previous}
                </Link>
              )}
              {more && page < 3334 && (
                <Link className={s.quiet} href={href(page + 1)}>
                  {t.next}
                </Link>
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
