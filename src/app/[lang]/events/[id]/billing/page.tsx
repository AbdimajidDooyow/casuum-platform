import { EventNav } from "@/features/events/navigation";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { BookHeader, Notice } from "@/components/event-book";
import { workspace } from "@/features/events/workspace";
import { price } from "@/features/billing/price";
import { checkout } from "@/features/billing/actions";
import { localBillingEnabled } from "@/features/billing/provider";
import { paymentStatus, tools, upgrade } from "@/features/billing/terms";
import { PaymentForm } from "@/features/billing/checkout";
import { copy, eventDate } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
import styles from "@/features/billing/billing.module.css";

export default async function Billing({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<{ issue?: string; p?: string; recent?: string }>;
}) {
  const p = await params,
    { db, lang, event, role } = await workspace(p.lang, p.id);
  if (role !== "owner") notFound();
  const so = lang === "so",
    t = copy[lang],
    q = await searchParams,
    n = Math.max(1, Math.min(10000, Math.floor(Number(q.p) || 1))),
    base = "/" + lang + "/events/" + event.id;
  const [packages, records, open] = await Promise.all([
    db
      .from("packages")
      .select("*")
      .eq("active", true)
      .gte("guest_limit", event.entitlement_limit)
      .gt("amount_minor", 0)
      .order("guest_limit")
      .order("id"),
    db
      .from("payments")
      .select(
        "id,provider,package_name,guest_limit,amount_minor,currency,status,created_at,reference,payment_transactions(id,status,created_at)",
      )
      .eq("event_id", event.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range((n - 1) * 20, n * 20),
    db
      .from("payments")
      .select("id,request_id,provider,package_name,amount_minor,currency")
      .eq("event_id", event.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const offers = packages.data?.filter((offer) => upgrade(event, offer)) ?? [];
  const pending = open.data,
    latest = records.data?.[0];
  const issues: Record<string, string> = {
    stale: so
      ? "Xirmadu way is beddeshay. Mar kale dooro."
      : "The package changed. Check the new terms and choose again.",
    reference: so
      ? "Hubi tixraaca. Isticmaal tixraac sax ah oo cusub."
      : "Check the receipt. Use a new reference with letters, numbers, dots, dashes or underscores.",
    pending: so ? "Lacag ayaa sugaysa hubin." : "A payment is already pending.",
    wait: so ? "Sug daqiiqad." : "Wait a minute and try again.",
  };
  const date = (value: string) =>
    eventDate(value, lang, event.timezone, { dateStyle: "medium", timeStyle: "short" });
  return (
    <>
      <BookHeader workspace locale={lang} switchPath={"events/" + event.id + "/billing"} />
      <main id="content" tabIndex={-1} className={s.frame + " " + styles.page}>
        <EventNav lang={lang} role={role} event={event} current="billing" />
        <header className={styles.header}>
          <h1 className={s.heading}>{so ? "Xirmada munaasabadda" : "Event package"}</h1>
          <Link href={base + "/edit"} className={s.quiet}>
            {so ? "Beddel tirada martida" : "Change guest limit"}
          </Link>
        </header>
        {q.issue && (
          <Notice error>{Object.hasOwn(issues, q.issue) ? issues[q.issue] : t.failed}</Notice>
        )}
        {packages.error || records.error || open.error ? (
          <Notice error>{t.failed}</Notice>
        ) : (
          <>
            {q.recent === "1" && n === 1 && latest && !pending && (
              <Notice error={latest.status === "failed" || latest.status === "rejected"}>
                {latest.package_name} · {paymentStatus(latest.status, lang)}.{" "}
                {["successful", "approved"].includes(latest.status)
                  ? so
                    ? "Xirmadu way shaqaynaysaa."
                    : "Your package is active."
                  : so
                    ? "Xirmadaadu isma beddelin."
                    : "Your package is unchanged."}
              </Notice>
            )}
            <div className={styles.split}>
              <section className={styles.current}>
                <p className={s.eyebrow}>
                  {so ? "Xirmada hadda" : "Current package"}
                  {event.package_source === "simulated" && (so ? " · Tijaabo" : " · Simulation")}
                </p>
                <h2>{event.package_name}</h2>
                <p>
                  {so ? "Xadka martida" : "Current package limit"} ·{" "}
                  {event.entitlement_limit.toLocaleString(lang)}
                </p>
                <small>
                  {so ? "Tirada la doortay" : "Guest limit set to"}{" "}
                  {event.capacity.toLocaleString(lang)}
                </small>
                <small>{tools(event, lang)}</small>
              </section>
              <div>
                {!localBillingEnabled() ? (
                  <p>{so ? "Lacag bixintu way xiran tahay." : "Payments are disabled."}</p>
                ) : pending ? (
                  <>
                    <strong>
                      {pending.package_name} · {price(pending.amount_minor, pending.currency, lang)}
                    </strong>
                    <Notice>
                      {pending.provider === "manual"
                        ? so
                          ? "Tixraaca lacagta waa la hubinayaa."
                          : "Your payment reference is awaiting review."
                        : so
                          ? "Lacagta tijaabadu way sugaysaa."
                          : "Test payment pending. Your package is unchanged."}
                    </Notice>
                    {pending.provider === "simulated" && (
                      <PaymentForm
                        lang={lang}
                        offers={[]}
                        event={event}
                        resume
                        action={checkout.bind(null, lang, event.id, pending.request_id)}
                      />
                    )}
                    {pending.provider === "manual" && (
                      <ActionDialog label={so ? "Ka noqo" : "Withdraw receipt"} cancel={t.cancel}>
                        <form
                          action={checkout.bind(null, lang, event.id, pending.id)}
                          className={s.form}
                        >
                          <p>
                            {so
                              ? "Tixraacan dib looma isticmaali karo."
                              : "This stops the review. You won’t be able to submit this reference again."}
                          </p>
                          <SubmitButton name="method" value="withdraw">
                            {so ? "Ka noqo" : "Confirm withdrawal"}
                          </SubmitButton>
                        </form>
                      </ActionDialog>
                    )}
                    <div>
                      <Link className={s.quiet} href={"/" + lang + "/account/help"}>
                        {so ? "Caawimo" : "Get help"}
                      </Link>
                    </div>
                  </>
                ) : !["draft", "published"].includes(event.state) ? (
                  <p>{so ? "Munaasabaddan way xiran tahay." : "This event is closed."}</p>
                ) : offers.length ? (
                  <PaymentForm
                    lang={lang}
                    offers={offers}
                    event={event}
                    resume={false}
                    action={checkout.bind(null, lang, event.id, randomUUID())}
                  />
                ) : (
                  <p>
                    {so
                      ? "Xirmo ka weyn hadda lama hayo."
                      : "No further upgrades are available for this event."}
                  </p>
                )}
              </div>
            </div>
            <section className={styles.history}>
              <h2 className={s.sectionTitle}>{so ? "Lacagihii hore" : "Payment history"}</h2>
              {records.data.length ? (
                <ul>
                  {records.data.slice(0, 20).map((r) => (
                    <li key={r.id}>
                      <div>
                        <strong>
                          {r.package_name} · {paymentStatus(r.status, lang)}
                        </strong>
                        <small>
                          {date(r.created_at)} ·{" "}
                          {r.provider === "simulated"
                            ? so
                              ? "Tijaabo"
                              : "Simulation"
                            : so
                              ? "Lacag moobil"
                              : "Mobile money"}
                        </small>
                      </div>
                      <b>{price(r.amount_minor, r.currency, lang)}</b>
                      <details>
                        <summary>{so ? "Faahfaahin" : "Transaction details"}</summary>
                        <small>
                          {so ? "Tixraac" : "Reference"} · {r.reference}
                        </small>
                        <small>
                          {t.capacity} · {r.guest_limit.toLocaleString(lang)}
                        </small>
                        {r.payment_transactions
                          .sort((a, b) => a.id - b.id)
                          .map((entry) => (
                            <small key={entry.id}>
                              #{entry.id} · {paymentStatus(entry.status, lang)} ·{" "}
                              {date(entry.created_at)}
                            </small>
                          ))}
                      </details>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={s.muted}>
                  {so ? "Lacag wali lama diiwaangelin." : "No payments recorded."}
                </p>
              )}
              <div className={s.actions}>
                {n > 1 && (
                  <Link className={s.quiet} href={"?p=" + (n - 1)}>
                    {t.previous}
                  </Link>
                )}
                {records.data.length > 20 && (
                  <Link className={s.quiet} href={"?p=" + (n + 1)}>
                    {t.next}
                  </Link>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
