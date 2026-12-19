"use client";
import { useState, useActionState } from "react";
import { inviteTeam, adjustTeam, joinTeam, transferTeam } from "./actions";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { Notice } from "@/components/event-book";
import { copy, type Locale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export function JoinTeam({ lang }: { lang: Locale }) {
  const [error, action] = useActionState(joinTeam.bind(null, lang), "");
  const so = lang === "so";
  return (
    <ActionDialog label={so ? "Ku biir koox" : "Join a team"} cancel={copy[lang].cancel}>
      <form action={action} className={s.form}>
        <label className={s.field}>
          {so ? "Koodhka martiqaadka" : "Invitation code"}
          <input
            required
            name="code"
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            maxLength={64}
          />
        </label>
        <SubmitButton>{so ? "Ku biir" : "Join team"}</SubmitButton>
      </form>
      {error && (
        <Notice error>
          {error === "capacity"
            ? so
              ? "Weydii qabanqaabiyaha inuu hubiyo kuraasta bannaan."
              : "Ask your host to check how many guest places are available."
            : so
              ? "Hubi koodhka iyo iimaylka lagu casuumay."
              : "Check the code and sign in with the email address that was invited."}
        </Notice>
      )}
    </ActionDialog>
  );
}
export function InviteTeam({ id, lang }: { id: string; lang: Locale }) {
  const so = lang === "so",
    [role, setRole] = useState("inviter"),
    [code, setCode] = useState(""),
    [error, setError] = useState(false),
    [copied, setCopied] = useState(false);
  return (
    <ActionDialog prominent label={so ? "Casuum qof" : "Invite someone"} cancel={copy[lang].cancel}>
      {!code && (
        <form
          className={s.form}
          action={async (f) => {
            try {
              const value = await inviteTeam(id, f);
              setCode(value || "");
              setCopied(false);
              setError(!value);
            } catch {
              setCode("");
              setError(true);
            }
          }}
        >
          <label className={s.field}>
            {copy[lang].email}
            <input type="email" required name="email" />
          </label>
          <label className={s.field}>
            {so ? "Doorka" : "Role"}
            <select name="role" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="inviter">{so ? "Casume" : "Family inviter"}</option>
              <option value="co_organizer">{so ? "Qabanqaabiye" : "Co-organizer"}</option>
              <option value="gate">{so ? "Shaqaalaha albaabka" : "Gate staff"}</option>
            </select>
          </label>
          <p className={s.muted} aria-live="polite">
            {role === "inviter"
              ? so
                ? "Waxay casuumi karaan martidooda ilaa xadka aad u dejiso."
                : "They can invite their own guests up to the limit you set."
              : role === "gate"
                ? so
                  ? "Waxay hubin karaan kaararka oo soo dhoweyn karaan martida."
                  : "They can scan passes, find guests and check them in."
                : so
                  ? "Waxay maamuli karaan casuumaadda, martida iyo gelitaanka."
                  : "They can edit the invitation, manage guests and check people in."}
          </p>
          {role === "inviter" && (
            <label className={s.field}>
              {copy[lang].capacity}
              <input type="number" required name="seats" min="0" defaultValue="1" />
            </label>
          )}
          <SubmitButton>{so ? "Samee koodh" : "Create invitation code"}</SubmitButton>
        </form>
      )}
      {code && (
        <>
          <p className={s.intro}>
            {so
              ? "La wadaag koodhkan qofka aad casuuntay."
              : "Share this code with the person you invited. They have seven days to enter it under Join a team in Your events."}
          </p>
          <input
            className={s.input}
            style={{ marginBottom: ".9rem" }}
            aria-label={so ? "Koodh" : "Invitation code"}
            readOnly
            value={code}
            onFocus={(e) => e.target.select()}
          />
          <button
            className={s.primary}
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(true);
                setError(false);
              } catch {
                setError(true);
              }
            }}
          >
            {so ? "Koobi garee" : "Copy code"}
          </button>
          <button
            className={s.quiet}
            type="button"
            onClick={() => {
              setCode("");
              setError(false);
              setCopied(false);
            }}
          >
            {so ? "Casuum qof kale" : "Invite another person"}
          </button>
          {copied && <Notice>{so ? "La guuriyay" : "Code copied."}</Notice>}
        </>
      )}
      {error && <Notice error>{copy[lang].failed}</Notice>}
    </ActionDialog>
  );
}
export function AdjustTeam({
  id,
  lang,
  member,
  seats,
  used,
  inviter,
}: {
  id: string;
  lang: Locale;
  member: string;
  seats: number;
  used: number;
  inviter: boolean;
}) {
  const so = lang === "so",
    [ok, setOk] = useState<boolean | null>(null);
  return (
    <ActionDialog label={so ? "Wax ka beddel" : "Manage access"} cancel={copy[lang].cancel}>
      <form className={s.form} action={async (f) => setOk(await adjustTeam(id, lang, member, f))}>
        {inviter ? (
          <label className={s.field}>
            {copy[lang].capacity}
            <input required name="seats" type="number" defaultValue={seats} min={used} />
          </label>
        ) : (
          <input type="hidden" name="seats" value="0" />
        )}
        <label>
          <input type="checkbox" name="disable" /> {so ? "Ka jooji gelitaanka" : "Remove access"}
        </label>
        <SubmitButton>{copy[lang].save}</SubmitButton>
      </form>
      {ok !== null && <Notice error={!ok}>{ok ? copy[lang].updated : copy[lang].failed}</Notice>}
    </ActionDialog>
  );
}

export function TransferTeam({
  id,
  lang,
  member,
  remaining,
  targets,
}: {
  id: string;
  lang: Locale;
  member: string;
  remaining: number;
  targets: { member: string; name: string }[];
}) {
  const so = lang === "so",
    [ok, setOk] = useState<boolean | null>(null);
  return (
    <ActionDialog label={so ? "Wareeji kuraas" : "Move unused places"} cancel={copy[lang].cancel}>
      <p className={s.intro}>
        {so
          ? "U wareeji kuraasta bannaan qof kale oo qoyska ah."
          : "Give some of this person’s unused places to another family inviter."}
      </p>
      <form
        className={s.form}
        action={async (f) => {
          try {
            setOk(await transferTeam(id, lang, member, f));
          } catch {
            setOk(false);
          }
        }}
      >
        <label className={s.field}>
          {so ? "Qofka helaya" : "Give places to"}
          <select required name="target" defaultValue="">
            <option value="" disabled>
              {so ? "Dooro qof" : "Choose someone"}
            </option>
            {targets.map((t) => (
              <option key={t.member} value={t.member}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          {so ? "Tirada kuraasta" : "Unused places to move"}
          <input required name="count" type="number" min={1} max={remaining} defaultValue={1} />
        </label>
        <SubmitButton>{so ? "Wareeji" : "Move places"}</SubmitButton>
      </form>
      {ok !== null && (
        <Notice error={!ok}>
          {ok
            ? copy[lang].updated
            : so
              ? "Hubi inta kursi ee bannaan."
              : "Check how many unused places are still available."}
        </Notice>
      )}
    </ActionDialog>
  );
}
