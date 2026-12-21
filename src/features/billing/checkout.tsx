import type { Tables } from "@/lib/supabase/database.types";
import { type Locale } from "@/i18n/locale";
import { price } from "./price";
import { paymentStatus, tools } from "./terms";
import { localBillingEnabled } from "./provider";
import { SubmitButton } from "@/components/action-dialog";
import s from "@/components/event-book.module.css";
import styles from "./billing.module.css";

export function PaymentForm({
  lang,
  offers,
  event,
  resume,
  action,
}: {
  lang: Locale;
  offers: Tables<"packages">[];
  event: Tables<"events">;
  resume: boolean;
  action: (form: FormData) => Promise<void>;
}) {
  const so = lang === "so";
  return (
    <form action={action}>
      {!resume && (
        <fieldset className={styles.options}>
          <legend>{so ? "Dooro xirmo munaasabaddan" : "Choose a package for this event"}</legend>
          {offers.map((offer, i) => (
            <label key={offer.id} className={styles.offer}>
              <input
                type="radio"
                required
                name="package"
                value={offer.id + ":" + offer.revision}
                defaultChecked={i === 0}
              />
              <span>
                <strong>{offer.name}</strong>
                <small>
                  {offer.guest_limit.toLocaleString(lang)} {so ? "marti" : "guests"}
                </small>
                <small>
                  {tools(
                    {
                      seating: event.seating || offer.seating,
                      bulk_import: event.bulk_import || offer.bulk_import,
                    },
                    lang,
                  )}
                </small>
              </span>
              <b>{price(offer.amount_minor, offer.currency, lang)}</b>
            </label>
          ))}
          <p className={s.muted}>
            {so
              ? "Hal mar ayaad bixisaa. Qalabkaagii hore wuu kuu harayaa."
              : "One payment per upgrade. You keep your existing tools."}
          </p>
        </fieldset>
      )}
      {!resume && (
        <section className={styles.controls}>
          <h3>{so ? "Ma haysaa rasiid?" : "Already have a receipt?"}</h3>
          <p>
            {so
              ? "Hubinta ka dib ayay xirmadu shaqaynaysaa. Ha gelin PIN ama lambarkaaga."
              : "A reviewer will check the reference and amount before activation. Never enter a PIN or phone number."}
          </p>
          <label className={s.field}>
            {so ? "Tixraaca lacagta moobilka" : "Mobile money receipt reference"}
            <input name="reference" required minLength={3} maxLength={100} autoComplete="off" />
          </label>
          <button className={s.secondary} name="method" value="manual">
            {so ? "U dir hubin" : "Submit for review"}
          </button>
        </section>
      )}
      {localBillingEnabled() && (
        <section className={styles.controls}>
          <h3>{so ? "Tijaabada lacag bixinta" : "Test a payment"}</h3>
          <p>
            {so
              ? "Tijaabo keliya. Lacag lagama jarayo."
              : "Local simulation only. No money will be charged."}
          </p>
          <label className={s.field}>
            {so ? "Natiijada tijaabada" : "Test result"}
            <select name="outcome">
              {(resume
                ? ["successful", "failed", "canceled"]
                : ["successful", "pending", "failed", "canceled"]
              ).map((value) => (
                <option key={value} value={value}>
                  {paymentStatus(value, lang)}
                </option>
              ))}
            </select>
          </label>
          <SubmitButton name="method" value={resume ? "resume" : "simulate"} formNoValidate>
            {resume
              ? so
                ? "Dhammaystir tijaabada"
                : "Finish test payment"
              : so
                ? "Tijaabi lacag bixinta"
                : "Run test payment"}
          </SubmitButton>
        </section>
      )}
    </form>
  );
}
