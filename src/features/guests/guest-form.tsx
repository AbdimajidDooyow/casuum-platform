"use client";
import { PeopleCount } from "@/components/people-count";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { copy, type Locale } from "@/i18n/locale";
import { ActionDialog } from "@/components/action-dialog";
import { Notice } from "@/components/event-book";
import { manageGuests } from "./actions";
import { parseGuestCsv } from "./csv";
import s from "@/components/event-book.module.css";

type Guest = { id: string; name: string; permitted: number; contact: string; group_name: string };

export function GuestForm({
  id,
  lang,
  guest,
  bulk = false,
  remaining,
}: {
  id: string;
  lang: Locale;
  guest?: Guest;
  bulk?: boolean;
  remaining?: number;
}) {
  const so = lang === "so";
  const t = copy[lang];
  const [people, setPeople] = useState<string>();
  const [csv, setCsv] = useState("");
  const [fileIssue, setFileIssue] = useState(false);
  const [status, setStatus] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();
  const readVersion = useRef(0);
  const rows = bulk ? parseGuestCsv(csv) : null;
  const label = bulk
    ? so
      ? "Soo geli CSV"
      : "Import CSV"
    : guest
      ? so
        ? "Wax ka beddel"
        : "Edit guest"
      : so
        ? "Ku dar marti"
        : "Add guest";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setStatus(null);
    startTransition(async () => {
      try {
        const saved = await manageGuests(id, lang, values);
        if (saved && !guest) {
          form.reset();
          setPeople(undefined);
          setCsv("");
        }
        setStatus(saved);
      } catch {
        setStatus(false);
      }
    });
  }

  return (
    <ActionDialog prominent={!guest && !bulk} label={label} cancel={t.cancel}>
      <form onSubmit={submit} onChange={() => setStatus(null)} aria-busy={pending}>
        <fieldset disabled={pending} className={s.form}>
          <input type="hidden" name="operation" value={bulk ? "import" : guest ? "edit" : "add"} />
          {guest && <input type="hidden" name="guest" value={guest.id} />}
          {bulk ? (
            <>
              <label className={s.field}>
                {so ? "Faylka CSV" : "CSV file"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    const version = ++readVersion.current;
                    setCsv("");
                    setFileIssue(false);
                    if (!file) return;
                    if (!file.size || file.size > 100000) {
                      setFileIssue(true);
                      return;
                    }
                    try {
                      const text = await file.text();
                      if (version === readVersion.current) setCsv(text);
                    } catch {
                      if (version === readVersion.current) setFileIssue(true);
                    }
                  }}
                />
              </label>
              <p className={s.muted}>
                {so ? "Ilaa 100 saf. Tiirarka" : "Up to 100 rows. Columns"} — name, seats, contact,
                group_name
              </p>
              <input type="hidden" name="csv" value={csv} />
              {(fileIssue || (csv && !rows)) && (
                <Notice error>
                  {so
                    ? "Hubi cabbirka faylka, tiirarka iyo safafka."
                    : "Use a CSV up to 100 KB with valid guest details and no duplicate rows."}
                </Notice>
              )}
              {rows && (
                <div>
                  <p>
                    {rows.length} {so ? "marti" : "guest records"}
                  </p>
                  <ul>
                    {rows.slice(0, 5).map((r, i) => (
                      <li key={i}>
                        {r.name} · {r.seats}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <>
              <label className={s.field}>
                {so ? "Magaca martida" : "Guest name"}
                <input name="name" required maxLength={150} defaultValue={guest?.name} />
              </label>
              <PeopleCount
                label={so ? "Tirada dadka" : "People invited"}
                lang={lang}
                name="seats"
                max={remaining ?? 100000}
                value={people ?? String(guest?.permitted ?? 1)}
                onChange={(value) => {
                  setStatus(null);
                  setPeople(value);
                }}
              />
              {remaining !== undefined && (
                <small className={s.muted}>
                  {so ? "Kuraasta kuu bannaan" : "Places left for you"} ·{" "}
                  {remaining.toLocaleString(lang)}
                </small>
              )}
              <details open={guest ? true : undefined}>
                <summary className={s.quiet}>
                  {so ? "Xiriir iyo koox" : "Contact and group"}
                </summary>
                <div className={s.form}>
                  <label className={s.field}>
                    {so ? "Xiriir (ikhtiyaari)" : "Contact (optional)"}
                    <input name="contact" maxLength={180} defaultValue={guest?.contact} />
                  </label>
                  <label className={s.field}>
                    {so ? "Koox (ikhtiyaari)" : "Group (optional)"}
                    <input name="group_name" maxLength={100} defaultValue={guest?.group_name} />
                  </label>
                </div>
              </details>
            </>
          )}
          {(!bulk || rows) && (
            <button className={s.primary} disabled={pending}>
              {bulk ? label : t.save}
            </button>
          )}
        </fieldset>
      </form>
      {guest && (
        <details>
          <summary className={s.quiet}>{so ? "Ka saar martida" : "Remove guest"}</summary>
          <p className={s.intro}>
            {so
              ? "Xiriirku wuu xirmayaa. Diiwaanka gelitaanka waa la haynayaa."
              : "The invitation link will stop working. Previous admissions stay in the guest history."}
          </p>
          <form onSubmit={submit} aria-busy={pending}>
            <input type="hidden" name="guest" value={guest.id} />
            <input type="hidden" name="operation" value="remove" />
            <button className={s.secondary} disabled={pending}>
              {so ? "Xaqiiji ka saarista" : "Confirm removal"}
            </button>
          </form>
        </details>
      )}
      {status !== null && (
        <Notice error={!status}>
          {status
            ? !guest && !bulk
              ? so
                ? "Martida waa la kaydiyay. Ku dar qof kale ama xir."
                : "Guest saved. Add another guest or close this window."
              : t.updated
            : so
              ? "Hubi magaca, liiska martida iyo kuraasta bannaan."
              : "Check the guest details, duplicates and available seats."}
        </Notice>
      )}
    </ActionDialog>
  );
}
export function ExtraRequest({
  id,
  lang,
  guest,
  seats,
}: {
  id: string;
  lang: Locale;
  guest: string;
  seats: number;
}) {
  const so = lang === "so",
    [failed, setFailed] = useState(false);
  return (
    <ActionDialog
      label={(so ? "Kuraas la codsaday" : "Extra places requested") + " · " + seats}
      cancel={copy[lang].cancel}
    >
      <form
        className={s.actions}
        action={async (f) => {
          try {
            setFailed(!(await manageGuests(id, lang, f)));
          } catch {
            setFailed(true);
          }
        }}
      >
        <input type="hidden" name="guest" value={guest} />
        <input type="hidden" name="expected" value={seats} />
        <button name="operation" value="approve" className={s.primary}>
          {so ? "Oggolow" : "Approve places"}
        </button>
        <button name="operation" value="decline" className={s.secondary}>
          {so ? "Diid" : "Decline request"}
        </button>
      </form>
      {failed && (
        <Notice error>
          {so
            ? "Hubi xadka martida ama codsiga cusub."
            : "Check available guest places or refresh to see the latest request."}
        </Notice>
      )}
    </ActionDialog>
  );
}
