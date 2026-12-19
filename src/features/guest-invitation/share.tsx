"use client";
import { useState } from "react";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { Notice } from "@/components/event-book";
import { type Locale, copy } from "@/i18n/locale";
import { whatsappLink } from "./presentation";
import { issue, revokeLink } from "./actions";
import s from "@/components/event-book.module.css";
export function ShareInvitation({
  id,
  guest,
  lang,
  name,
}: {
  id: string;
  guest: string;
  name: string;
  lang: Locale;
}) {
  const so = lang === "so",
    [link, setLink] = useState(""),
    [failed, setFailed] = useState(false),
    [copied, setCopied] = useState(false),
    [revoked, setRevoked] = useState(false);
  async function createLink() {
    setFailed(false);
    try {
      const token = await issue(id, guest);
      if (!token) {
        setFailed(true);
        return;
      }
      setLink(location.origin + "/" + lang + "/i#" + token);
      setCopied(false);
      setRevoked(false);
    } catch {
      setFailed(true);
    }
  }
  const replacementWarning = so
    ? "Xiriir cusub ayaa joojinaya xiriirkii hore iyo kaarkii gelitaanka."
    : "Creating a new link replaces this guest’s previous invitation link and entry pass.";
  return (
    <ActionDialog label={so ? "Casuum" : "Invite"} cancel={copy[lang].cancel}>
      <p className={s.eyebrow}>
        {so ? "Ku socota" : "For"} {name}
      </p>
      {link ? (
        <>
          <label className={s.field}>
            {so ? "Xiriirka martida" : "Guest link"}
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <div className={s.actions}>
            <button
              className={s.primary}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                  setFailed(false);
                } catch {
                  setFailed(true);
                }
              }}
            >
              {copied ? (so ? "La guuriyay" : "Copied") : so ? "Koobi garee" : "Copy link"}
            </button>
            <a
              className={s.secondary}
              href={whatsappLink(link, lang)}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
            <button
              className={s.quiet}
              onClick={async () => {
                try {
                  if (navigator.share) await navigator.share({ url: link });
                  else {
                    await navigator.clipboard.writeText(link);
                    setCopied(true);
                  }
                } catch (error) {
                  if (!(error instanceof DOMException && error.name === "AbortError"))
                    setFailed(true);
                }
              }}
            >
              {so ? "La wadaag" : "Share"}
            </button>
          </div>
          <details>
            <summary className={s.quiet}>{so ? "Beddel xiriirka" : "Replace guest link"}</summary>
            <form className={s.form} action={createLink}>
              <p className={s.intro}>{replacementWarning}</p>
              <SubmitButton>{so ? "Xaqiiji beddelka" : "Replace link and pass"}</SubmitButton>
            </form>
          </details>
        </>
      ) : (
        <form className={s.form} action={createLink}>
          <p className={s.intro}>{replacementWarning}</p>
          <SubmitButton>{so ? "Samee xiriir" : "Create guest link"}</SubmitButton>
        </form>
      )}
      <details>
        <summary className={s.quiet}>{so ? "Jooji xiriirka" : "Revoke guest link"}</summary>
        <form
          action={async () => {
            setFailed(false);
            try {
              if (!(await revokeLink(id, guest))) {
                setFailed(true);
                return;
              }
              setRevoked(true);
              setLink("");
              setCopied(false);
            } catch {
              setFailed(true);
            }
          }}
        >
          <SubmitButton>{so ? "Xaqiiji" : "Confirm revocation"}</SubmitButton>
        </form>
      </details>
      {revoked && (
        <Notice>
          {so ? "Xiriirku wuu xirmay." : "The guest link and entry pass are revoked."}
        </Notice>
      )}
      {failed && <Notice error>{copy[lang].failed}</Notice>}
    </ActionDialog>
  );
}
