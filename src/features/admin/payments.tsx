import { localBillingEnabled } from "@/features/billing/provider";
import { copy } from "@/i18n/locale";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { price } from "@/features/billing/price";
import { paymentStatus, tools } from "@/features/billing/terms";
import { type AdminView, timestamp } from "./context";
import s from "@/components/event-book.module.css";

export async function payments({ db, lang, start, term, openOnly, act }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  let query = db
    .from("payments")
    .select(
      "id,reference,provider,submitted_by,status,created_at,reviewed_at,amount_minor,currency,package_name,guest_limit,seating,bulk_import,events(title,state),payment_transactions(id,created_at,status)",
    )
    .order("created_at", { ascending: false })
    .order("id");
  if (openOnly) query = query.eq("status", "pending").eq("provider", "manual");
  if (term) query = query.ilike("reference", "%" + term.replace(/[\\%_]/g, "\\$&") + "%");
  const [
    { data, error },
    {
      data: { user },
    },
  ] = await Promise.all([query.range(start, start + 30), db.auth.getUser()]);
  if (error || !user) throw Error("Payments unavailable");
  return {
    more: data.length > 30,
    rows: data.slice(0, 30).map((r) => {
      const amount = price(r.amount_minor, r.currency, lang);
      const manual = r.provider === "manual",
        own = user.id === r.submitted_by;
      const closed = !r.events || !["draft", "published"].includes(r.events.state);
      return (
        <li key={r.id} className={s.row}>
          <div className={s.rowText}>
            <strong>
              {r.events?.title} · {amount}
            </strong>
            <small>
              {r.package_name} · {r.guest_limit.toLocaleString(lang)} {so ? "marti" : "guests"}
            </small>
            <small>
              {manual ? (so ? "Lacag moobil" : "Mobile money") : so ? "Tijaabo" : "Simulation"} ·{" "}
              {timestamp(r.created_at, lang)}
            </small>
            <small>{r.reference}</small>
            <details>
              <summary>{so ? "Faahfaahin" : "Transaction details"}</summary>
              <small>{r.id}</small>
              {r.payment_transactions
                .sort((a, b) => a.id - b.id)
                .map((x) => (
                  <small key={x.id}>
                    #{x.id} · {paymentStatus(x.status, lang)} · {timestamp(x.created_at, lang)}
                  </small>
                ))}
            </details>
          </div>
          <div>
            <b>{paymentStatus(r.status, lang)}</b>
            {localBillingEnabled() &&
              r.status === "pending" &&
              manual &&
              (own ? (
                <small>{so ? "Maamule kale ha hubiyo." : "Another admin must review."}</small>
              ) : (
                <ActionDialog label={so ? "Hubi" : "Review payment"} cancel={t.cancel}>
                  <p>
                    <strong>
                      {r.events?.title} · {r.package_name}
                    </strong>
                  </p>
                  <p>{r.reference}</p>
                  <p>
                    {amount} · {r.guest_limit.toLocaleString(lang)} {so ? "marti" : "guests"}
                  </p>
                  <p className={s.muted}>{tools(r, lang)}</p>
                  <p className={s.intro}>
                    {closed
                      ? so
                        ? "Munaasabaddan way xiran tahay."
                        : "This event is closed. Reopen it before approval."
                      : so
                        ? "Hubi tixraaca, lacagta iyo cidda heshay ka hor ansixinta."
                        : "Match the reference, amount, currency and recipient against your mobile money record before approving."}
                  </p>
                  <form action={act} className={s.actions}>
                    <input type="hidden" name="op" value="review" />
                    <input type="hidden" name="id" value={r.id} />
                    {!closed && (
                      <SubmitButton name="decision" value="approve">
                        {so ? "Ansixi" : "Approve payment"}
                      </SubmitButton>
                    )}
                    <button type="submit" className={s.secondary} name="decision" value="reject">
                      {so ? "Diid" : "Reject payment"}
                    </button>
                  </form>
                </ActionDialog>
              ))}
          </div>
        </li>
      );
    }),
  };
}
