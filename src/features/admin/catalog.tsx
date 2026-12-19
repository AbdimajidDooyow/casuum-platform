import { Ornament } from "@/features/invitations/ornament";
import { randomUUID } from "node:crypto";
import { copy } from "@/i18n/locale";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { somaliStyles } from "@/i18n/gallery";
import { templates } from "@/features/invitations/catalog";
import { price, currencies, priceInput } from "@/features/billing/price";
import { tools } from "@/features/billing/terms";
import type { AdminView } from "./context";
import s from "@/components/event-book.module.css";
import styles from "./admin.module.css";

export async function packages({ db, lang, start, act }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  const { data, error } = await db
    .from("packages")
    .select("*")
    .order("active", { ascending: false })
    .order("guest_limit")
    .order("id")
    .range(start, start + 30);
  if (error) throw Error("Packages unavailable");
  const rows = [null, ...data.slice(0, 30)].map((r) => {
    const starter = r?.id === "starter";
    const label = r
      ? so
        ? "Wax ka beddel"
        : "Edit package"
      : so
        ? "Abuur xirmo"
        : "Create package";
    return (
      <li className={s.row} key={r?.id || "new"}>
        <div className={s.rowText}>
          <strong>{r?.name || (so ? "Xirmo cusub" : "New package")}</strong>
          {r ? (
            <>
              <small>
                {price(r.amount_minor, r.currency, lang)} · {r.guest_limit.toLocaleString(lang)}{" "}
                {so ? "marti" : "guests"} ·{" "}
                {r.active ? (so ? "La heli karo" : "Available") : so ? "Qarsoon" : "Hidden"}
              </small>
              <small>{tools(r, lang)}</small>
            </>
          ) : (
            <small>
              {so
                ? "Isbeddelku ma saameynayo xirmooyinka hore."
                : "Changes only apply to new orders."}
            </small>
          )}
        </div>
        <ActionDialog label={label} cancel={t.cancel}>
          <form className={s.form} action={act}>
            <input type="hidden" name="op" value="package" />
            <input type="hidden" name="id" value={r?.id ?? randomUUID()} />
            <input type="hidden" name="revision" value={r?.revision ?? 0} />
            <label className={s.field}>
              {so ? "Magaca xirmada" : "Package name"}
              <input required name="label" maxLength={100} defaultValue={r?.name} />
            </label>
            <label className={s.field}>
              {t.capacity}
              <input
                required
                type="number"
                name="limit"
                min={1}
                max={100000}
                defaultValue={r?.guest_limit}
              />
            </label>
            <div className={styles.price}>
              <label className={s.field}>
                {so ? "Qiimaha" : "Price"}
                <input
                  required
                  name="price"
                  inputMode="decimal"
                  pattern="[0-9]+([.][0-9]{1,2})?"
                  placeholder="12.50"
                  readOnly={starter}
                  defaultValue={r ? priceInput(r.amount_minor, r.currency) : undefined}
                />
              </label>
              <label className={s.field}>
                {so ? "Lacagta" : "Currency"}
                <select name="currency" defaultValue={r?.currency ?? "USD"}>
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            {!starter && (
              <small className={s.muted}>
                {so ? "Geli shilin Soomaali oo dhan." : "Use whole shillings for SOS."}
              </small>
            )}
            <fieldset className={styles.checks}>
              <legend>{so ? "Qalabka ku jira" : "Included tools"}</legend>
              <label>
                <input type="checkbox" name="seating" defaultChecked={r?.seating ?? true} />
                {so ? "Fadhiga" : "Seating"}
              </label>
              <label>
                <input type="checkbox" name="import" defaultChecked={r?.bulk_import ?? true} />
                {so ? "Soo gelinta CSV" : "CSV guest import"}
              </label>
              {!starter && (
                <label>
                  <input type="checkbox" name="active" defaultChecked={r?.active ?? true} />
                  {so ? "La heli karo" : "Available for purchase"}
                </label>
              )}
            </fieldset>
            <p className={s.muted}>
              {starter
                ? so
                  ? "Xirmadani waa bilaash oo loogu talagalay munaasabadaha cusub."
                  : "Starter is free. These settings apply to new events."
                : so
                  ? "Qalabkii hore wuu u harayaa martigeliyaha."
                  : "An upgrade keeps the tools an event already has."}
            </p>
            <SubmitButton>{t.save}</SubmitButton>
          </form>
        </ActionDialog>
      </li>
    );
  });
  return { rows, more: data.length > 30 };
}

export async function designs({ db, lang, act, start, term }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  const { data, error } = await db.from("template_availability").select("*");
  if (error) throw Error("Templates unavailable");
  const paused = new Set(data.filter((t) => !t.enabled).map((t) => t.template_key));
  const matches = templates.filter((v) =>
    [v.name, v.style, somaliStyles[v.style], t.kinds[v.occasion], v.key].some((name) =>
      name.toLowerCase().includes(term.toLowerCase()),
    ),
  );
  return {
    more: matches.length > start + 30,
    rows: matches.slice(start, start + 30).map((v) => {
      const active = !paused.has(v.key);
      return (
        <li key={v.key} className={s.row}>
          <div className={s.rowText}>
            <div className={styles.template}>
              <span
                className={styles.swatch}
                aria-hidden
                style={{ background: v.paper, color: v.ink }}
              >
                {v.motif ? (
                  <Ornament motif={v.motif} />
                ) : (
                  v.name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")
                )}
              </span>
              <div>
                <strong>{v.name}</strong>
                <small>
                  {t.kinds[v.occasion]} {" / "} {so ? somaliStyles[v.style] : v.style} ·{" "}
                  {active ? (so ? "La heli karo" : "Available") : so ? "La hakiyay" : "Paused"}
                </small>
              </div>
            </div>
          </div>
          <form action={act}>
            <input type="hidden" name="op" value="template" />
            <input type="hidden" name="id" value={v.key} />
            <input type="hidden" name="enable" value={active ? "no" : "yes"} />
            <button className={s.quiet}>
              {active ? (so ? "Hakad geli" : "Pause new use") : so ? "Fur" : "Make available"}
            </button>
          </form>
        </li>
      );
    }),
  };
}
