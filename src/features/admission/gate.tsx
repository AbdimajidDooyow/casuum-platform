"use client";
import { PeopleCount } from "@/components/people-count";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ScanLine, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { copy, type Locale } from "@/i18n/locale";
import { Notice } from "@/components/event-book";
import { SubmitButton } from "@/components/action-dialog";
import { admit, inspectPass, lookupGuest } from "./actions";
import { parseEntryCode, validAdmissionCount } from "./entry-code";
import s from "@/components/event-book.module.css";
import styles from "./gate.module.css";

const Camera = dynamic(() => import("./camera").then((m) => m.Camera), { ssr: false });
type Guest = Awaited<ReturnType<typeof lookupGuest>>[number];
type Operation = Parameters<typeof admit>[1];

export function Gate({
  id,
  lang,
  owner,
  welcomed,
  remaining,
  open,
}: {
  id: string;
  lang: Locale;
  owner: boolean;
  welcomed: number;
  remaining: number;
  open: boolean;
}) {
  const so = lang === "so",
    t = copy[lang],
    router = useRouter();
  const [camera, setCamera] = useState(false),
    [checking, setChecking] = useState(false);
  const [matches, setMatches] = useState<Guest[] | null>(null),
    [selected, select] = useState<{ guest: Guest; pass: string | null } | null>(null);
  const [note, setNote] = useState<{ message: string; error: boolean } | null>(null),
    [offline, setOffline] = useState(false);
  const [pending, startTransition] = useTransition(),
    [uncertain, setUncertain] = useState(false),
    [searching, setSearching] = useState(false);
  const operation = useRef<Operation | null>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const requestInProgress = useRef(false);

  useEffect(() => {
    const connection = () => setOffline(!navigator.onLine);
    connection();
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    return () => {
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
    };
  }, []);

  const scanned = useCallback(
    async (code: string) => {
      setCamera(false);
      setNote(null);
      setChecking(true);
      try {
        const pass = parseEntryCode(code),
          guest = pass ? await inspectPass(id, pass) : null;
        if (guest && pass) {
          select({ guest, pass });
          return;
        }
        setNote({
          error: true,
          message: so
            ? "Kaarkan munaasabaddan kama shaqaynayo."
            : "This pass can’t be used for this event.",
        });
      } catch {
        setNote({
          error: true,
          message: so
            ? "Kaarka lama hubin. Mar kale akhri marka xiriirku soo noqdo."
            : "Couldn’t check the pass. Scan again when you’re online.",
        });
      } finally {
        setChecking(false);
      }
    },
    [id, so],
  );
  const cameraError = useCallback(() => {
    setCamera(false);
    setNote({
      error: true,
      message: so
        ? "Kaamiradu ma furmin. Magac ku raadi."
        : "Camera unavailable. Look up the guest by name.",
    });
    searchField.current?.focus();
  }, [so]);
  async function search(form: FormData) {
    setSearching(true);
    setNote(null);
    select(null);
    setCamera(false);
    try {
      setMatches(await lookupGuest(id, String(form.get("q") || "")));
    } catch {
      setMatches(null);
      setNote({ error: true, message: t.failed });
    } finally {
      setSearching(false);
    }
  }
  function submit(input: Operation) {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    operation.current = input;
    startTransition(async () => {
      let result: Awaited<ReturnType<typeof admit>>;
      try {
        result = await admit(id, input);
      } catch {
        result = "uncertain";
      }
      requestInProgress.current = false;
      setUncertain(result === "uncertain");
      if (result === "uncertain") {
        setNote({
          error: true,
          message: so
            ? "Gelitaanka lama xaqiijin. Isku day isla gelitaankan mar kale."
            : "Admission hasn’t been confirmed. Retry this same check-in when connected.",
        });
        return;
      }
      operation.current = null;
      setCamera(false);
      select(null);
      setMatches(null);
      router.refresh();
      if (result === "refused") {
        setNote({
          error: true,
          message: so
            ? "Gelitaanka lama oggolaan. Mar kale hubi martida iyo kuraasta haray."
            : "Admission refused. Check the guest’s current places before trying again.",
        });
      } else {
        setNote({
          error: false,
          message: input.reason
            ? so
              ? "Gelitaanka waa la saxay."
              : "Admission corrected."
            : so
              ? "Martida waa la soo dhoweeyay."
              : "Guest welcomed.",
        });
      }
    });
  }
  function confirm(form: FormData, correction = false) {
    if (!selected) return;
    const count = Number(form.get("count"));
    const available = correction
      ? selected.guest.already_in
      : selected.guest.expected - selected.guest.already_in;
    const reason = correction ? String(form.get("reason") || "").trim() : undefined;
    if (!validAdmissionCount(count, available) || (correction && !reason)) return;
    submit({
      guest: correction || !selected.pass ? selected.guest.guest_id : null,
      pass: correction ? null : selected.pass,
      count,
      operation: crypto.randomUUID(),
      reason,
    });
  }

  const locked = pending || uncertain || checking || searching;
  const places = selected ? selected.guest.expected - selected.guest.already_in : 0;
  return (
    <div className={styles.gate}>
      <div className={styles.summary} aria-label={so ? "Tirada gelitaanka" : "Attendance totals"}>
        <span>
          {welcomed.toLocaleString(lang)} {so ? "soo galay" : "welcomed"}
        </span>
        <span>
          {remaining.toLocaleString(lang)} {so ? "la sugayo" : "still expected"}
        </span>
      </div>
      {offline && (
        <Notice error>
          {so
            ? "Xiriir ma jiro. Sug inta uu soo noqonayo."
            : "You’re offline. Wait for a connection before admitting guests."}
        </Notice>
      )}
      {note && <Notice error={note.error}>{note.message}</Notice>}
      {uncertain && (
        <button
          className={s.primary}
          disabled={pending || offline}
          onClick={() => {
            if (operation.current) submit(operation.current);
          }}
        >
          {so ? "Xaqiiji isla gelitaanka" : "Retry this check-in"}
        </button>
      )}
      {!open && <p>{so ? "Albaabku wuu xiran yahay." : "Admissions are closed."}</p>}
      {open && !uncertain && !selected && (
        <section className={styles.scan}>
          <button
            className={s.primary}
            disabled={locked || offline}
            onClick={() => {
              setCamera(!camera);
              setMatches(null);
              setNote(null);
            }}
          >
            {!camera && <ScanLine aria-hidden />}
            {camera ? t.cancel : so ? "Akhri koodhka" : "Scan entry pass"}
          </button>
          {camera && (
            <>
              <p className={s.muted}>
                {so
                  ? "Kaarka geli muuqaalka kaamirada."
                  : "Hold the QR code in view of the camera."}
              </p>
              <Camera
                onScan={scanned}
                onError={cameraError}
                label={so ? "Kaamirada" : "QR scanner camera"}
              />
            </>
          )}
          {checking && (
            <p role="status">{so ? "Kaarka ayaa la hubinayaa…" : "Checking the pass…"}</p>
          )}
        </section>
      )}
      {!uncertain && !selected && (
        <form className={s.form} action={search}>
          <fieldset disabled={locked || offline} className={s.form}>
            <label className={s.field}>
              {so ? "Raadi magaca martida" : "Find guest by name"}
              <input
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                ref={searchField}
                name="q"
                required
                minLength={2}
                maxLength={150}
              />
            </label>
            <button className={s.secondary} aria-busy={searching}>
              <Search aria-hidden />
              {so ? "Raadi" : "Search guests"}
            </button>
          </fieldset>
        </form>
      )}
      {matches &&
        (matches.length ? (
          <ul>
            {matches.map((guest) => (
              <li key={guest.guest_id}>
                <button
                  className={s.row + " " + styles.match}
                  disabled={locked || offline}
                  onClick={() => {
                    select({ guest, pass: null });
                    setMatches(null);
                    setNote(null);
                  }}
                >
                  {guest.guest_name} · {guest.expected - guest.already_in}{" "}
                  {so ? "haray" : "remaining"}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>{so ? "Marti lama helin." : "No matching guests with a confirmed reply."}</p>
        ))}
      {selected && !uncertain && (
        <section className={styles.result} key={selected.guest.guest_id} aria-live="polite">
          <h2 className={s.sectionTitle}>{selected.guest.guest_name}</h2>
          <p>
            {selected.guest.already_in} / {selected.guest.expected}{" "}
            {so ? "soo galay" : "already welcomed"}
          </p>
          <p className={s.intro}>
            {places > 0
              ? so
                ? `${places} qof ayaa haray.`
                : `${places} remaining`
              : so
                ? "Dhammaan martida way soo galeen."
                : "Everyone on this pass has already been welcomed."}
          </p>
          {open && places > 0 && (
            <form className={s.form} action={(form) => confirm(form)}>
              <fieldset disabled={pending || offline} className={s.form}>
                <PeopleCount
                  label={so ? "Tirada dadka hadda jooga" : "People arriving now"}
                  lang={lang}
                  name="count"
                  max={places}
                />
                <SubmitButton>{so ? "Xaqiiji gelitaanka" : "Confirm admission"}</SubmitButton>
              </fieldset>
            </form>
          )}
          {owner && selected.guest.already_in > 0 && (
            <details>
              <summary className={s.quiet}>
                {so ? "Sax gelitaanka" : "Correct an admission"}
              </summary>
              <form className={s.form} action={(form) => confirm(form, true)}>
                <fieldset disabled={pending || offline} className={s.form}>
                  <label className={s.field}>
                    {so ? "Tirada la celinayo" : "People to subtract"}
                    <input
                      type="number"
                      inputMode="numeric"
                      name="count"
                      min={1}
                      max={selected.guest.already_in}
                      defaultValue={1}
                      required
                    />
                  </label>
                  <label className={s.field}>
                    {so ? "Sababta" : "Correction reason"}
                    <input name="reason" required maxLength={300} />
                  </label>
                  <SubmitButton>{so ? "Kaydi sixitaanka" : "Save correction"}</SubmitButton>
                </fieldset>
              </form>
            </details>
          )}
          <button className={s.quiet} disabled={pending} onClick={() => select(null)}>
            {so ? "Martida xigta" : "Next guest"}
          </button>
        </section>
      )}
    </div>
  );
}
