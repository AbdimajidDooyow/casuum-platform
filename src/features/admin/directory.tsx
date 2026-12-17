import { copy, eventDate } from "@/i18n/locale";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { type AdminView, timestamp } from "./context";
import s from "@/components/event-book.module.css";

export async function people({ db, lang, term, start, act }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  const { data, error } = await db.rpc("admin_people", { term, page_start: start });
  if (error) throw Error("Directory unavailable");
  return {
    more: data.length > 30,
    rows: data.slice(0, 30).map((r) => (
      <li key={r.id} className={s.row}>
        <div className={s.rowText}>
          <strong>{r.name || r.email}</strong>
          {r.name && <small>{r.email}</small>}
          <small>
            {r.protected
              ? so
                ? "Maamule"
                : "Administrator"
              : r.suspended
                ? so
                  ? "Xiran"
                  : "Suspended"
                : so
                  ? "Furan"
                  : "Active"}{" "}
            · {timestamp(r.joined, lang)}
          </small>
        </div>
        {!r.protected && (
          <ActionDialog
            label={
              r.suspended
                ? so
                  ? "Dib u fur"
                  : "Restore account"
                : so
                  ? "Xir gelitaanka"
                  : "Suspend account"
            }
            cancel={t.cancel}
          >
            <form className={s.form} action={act}>
              <input type="hidden" name="op" value={r.suspended ? "restore" : "suspend"} />
              <input name="id" type="hidden" value={r.id} />
              <p>
                <strong>{r.name}</strong>
                <br />
                {r.email}
              </p>
              <p>
                {r.suspended
                  ? so
                    ? "Qofkani mar kale ayuu geli karaa."
                    : "They will be able to sign in again."
                  : so
                    ? "Gelitaanka waa la joojinayaa. Xogta waa la haynayaa."
                    : "They will lose access. Their event records will be kept."}
              </p>
              <SubmitButton>{so ? "Xaqiiji" : "Confirm change"}</SubmitButton>
            </form>
          </ActionDialog>
        )}
      </li>
    )),
  };
}

export async function events({ db, lang, term, start, act }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  const { data, error } = await db.rpc("admin_events", { term, page_start: start });
  if (error) throw Error("Events unavailable");
  return {
    more: data.length > 30,
    rows: data.slice(0, 30).map((r) => {
      const archived = r.state === "archived";
      return (
        <li key={r.id} className={s.row}>
          <div className={s.rowText}>
            <strong>{r.title}</strong>
            <small>
              {t.state[r.state]} · {r.host} ·{" "}
              {eventDate(r.starts_at, lang, r.zone, { dateStyle: "medium" })}
            </small>
            <small>
              {r.package_name} · {t.capacity} {r.capacity.toLocaleString(lang)} /{" "}
              {r.guest_limit.toLocaleString(lang)}
            </small>
          </div>
          <ActionDialog
            label={
              archived
                ? so
                  ? "Qabyo ku celi"
                  : "Restore to draft"
                : so
                  ? "Kaydi"
                  : "Archive event"
            }
            cancel={t.cancel}
          >
            <form action={act} className={s.form}>
              <input type="hidden" name="op" value={archived ? "reopen" : "archive"} />
              <input type="hidden" name="id" value={r.id} />
              <p>
                <strong>{r.title}</strong> · {r.host}
              </p>
              <p>
                {archived
                  ? so
                    ? "Martigeliyaha ayaa dib u daabici kara."
                    : "The host can review the draft and publish it again."
                  : so
                    ? "Martidu ma furi karaan casuumaadda."
                    : "Guests will lose access to their invitations."}
              </p>
              <SubmitButton>
                {archived
                  ? so
                    ? "Xaqiiji"
                    : "Confirm restore"
                  : so
                    ? "Xaqiiji"
                    : "Confirm archive"}
              </SubmitButton>
            </form>
          </ActionDialog>
        </li>
      );
    }),
  };
}

export async function support({ db, lang, start, openOnly, act }: AdminView) {
  const so = lang === "so",
    t = copy[lang];
  const { data, error } = await db.rpc("admin_support", { open_only: openOnly, page_start: start });
  if (error) throw Error("Support unavailable");
  return {
    more: data.length > 30,
    rows: data.slice(0, 30).map((r) => (
      <li className={s.row} key={r.id}>
        <div className={s.rowText}>
          <strong>{r.requester || r.email}</strong>
          <small>
            {r.email} · {timestamp(r.created_at, lang)}
          </small>
          <p>{r.message}</p>
          {r.response && (
            <small>
              {so ? "Jawaab" : "Reply"} · {r.response}
            </small>
          )}
        </div>
        {!r.response && (
          <ActionDialog label={so ? "Ka jawaab" : "Reply"} cancel={t.cancel}>
            <form action={act} className={s.form}>
              <input type="hidden" name="op" value="answer" />
              <input type="hidden" name="id" value={r.id} />
              <p>{r.message}</p>
              <label className={s.field}>
                {so ? "Jawaabta" : "Your reply"}
                <textarea name="answer" required maxLength={1600} />
              </label>
              <SubmitButton>{so ? "Dir jawaabta" : "Send reply"}</SubmitButton>
            </form>
          </ActionDialog>
        )}
      </li>
    )),
  };
}

const actions: Record<string, [string, string]> = {
  payment_approved: ["Payment approved", "Lacag la ansixiyay"],
  payment_rejected: ["Payment rejected", "Lacag la diiday"],
  support_answered: ["Support request answered", "Codsi laga jawaabay"],
  template_paused: ["Template paused", "Naqshad la hakiyay"],
  template_enabled: ["Template enabled", "Naqshad la furay"],
  account_suspended: ["Account suspended", "Akoon la xiray"],
  account_restored: ["Account restored", "Akoon dib loo furay"],
  event_archived: ["Event archived", "Munaasabad la kaydiyay"],
  event_restored: ["Event restored", "Munaasabad dib loo furay"],
  package_updated: ["Package updated", "Xirmo la beddelay"],
};
export async function audit({ db, lang, start }: AdminView) {
  const { data, error } = await db.rpc("admin_history_page", { page_start: start });
  if (error) throw Error("Audit unavailable");
  return {
    more: data.length > 30,
    rows: data.slice(0, 30).map((r) => (
      <li className={s.row} key={r.record_id}>
        <div className={s.rowText}>
          <strong>
            {actions[r.action]?.[lang === "so" ? 1 : 0] ?? r.action.replaceAll("_", " ")}
          </strong>
          <small>
            {r.actor} · {timestamp(r.at_time, lang)}
          </small>
          <details>
            <summary>
              {lang === "so" ? "Faahfaahin" : "Record details"} · #{r.record_id}
            </summary>
            <small>
              {lang === "so" ? "Maamule" : "Administrator"} · {r.actor_id}
            </small>
            <small>
              {lang === "so" ? "Diiwaan" : "Subject"} · {r.subject}
            </small>
          </details>
        </div>
      </li>
    )),
  };
}
