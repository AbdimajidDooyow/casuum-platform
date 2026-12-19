"use client";
import { PeopleCount } from "@/components/people-count";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { BrandMark } from "@/features/landing/brand-mark";
import { ArrowDown, MailOpen } from "lucide-react";
import Image from "next/image";
import { Invitation } from "@/features/invitations/invitation";
import { findTemplate } from "@/features/invitations/catalog";
import { SubmitButton } from "@/components/action-dialog";
import { Notice } from "@/components/event-book";
import { copy, eventDate, type Locale } from "@/i18n/locale";
import { openInvitation, recordOpen, respond } from "./actions";
import { invitationFile, replyPayload } from "./presentation";
import s from "@/components/event-book.module.css";
import g from "./guest.module.css";

type Details = NonNullable<Awaited<ReturnType<typeof openInvitation>>>;

function listenHash(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}
export function GuestInvitation({ lang }: { lang: Locale }) {
  const token = useSyncExternalStore(
    listenHash,
    () => location.hash.slice(1),
    () => null,
  );
  return token === null ? (
    <main className={s.frame} aria-busy="true" />
  ) : (
    <InvitationLink key={token} token={token} lang={lang} />
  );
}

function InvitationLink({ token, lang }: { token: string; lang: Locale }) {
  const so = lang === "so",
    t = copy[lang];
  const [data, setData] = useState<Details | null>(null);
  const [state, setState] = useState<"loading" | "missing" | "error" | "ready">("loading");
  const [attempt, retry] = useState(0);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    let active = true;
    openInvitation(token)
      .then((value) => {
        if (active) {
          setData(value);
          setState(value ? "ready" : "missing");
        }
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [token, attempt]);

  if (state === "loading")
    return (
      <main className={s.loading}>
        <p role="status">{so ? "Casuumaadda ayaa furmaysa…" : "Opening your invitation…"}</p>
      </main>
    );
  if (!data || state !== "ready")
    return (
      <main className={s.formPage}>
        <h1 className={s.heading}>
          {so ? "Casuumaaddu ma furmin." : "This invitation couldn’t be opened."}
        </h1>
        <p>
          {state === "missing"
            ? so
              ? "Weydiiso qofka ku casuumay xiriirka ugu dambeeyay."
              : "Ask your host for your latest invitation link."
            : t.failed}
        </p>
        <button
          className={s.quiet}
          onClick={() => {
            setState("loading");
            retry((a) => a + 1);
          }}
        >
          {t.tryAgain}
        </button>
      </main>
    );
  const invitation = data;
  if (!revealed)
    return (
      <main className={g.envelope}>
        <div className={g.letter}>
          <BrandMark />
          <p>{so ? "Casuumaad kuu gaar ah" : "An invitation for"}</p>
          <h1 className={s.heading}>{data.guest}</h1>
        </div>
        <button
          className={s.primary}
          onClick={() => {
            setRevealed(true);
            void recordOpen(token).catch(() => {});
          }}
        >
          <MailOpen aria-hidden />
          {so ? "Fur casuumaadda" : "Open invitation"}
        </button>
      </main>
    );

  async function saveReply(form: FormData) {
    const values = replyPayload(form);
    if (!values) return false;
    const saved = await respond(token, values.count, values.extra);
    const updated = await openInvitation(token);
    setData(updated);
    if (!updated) setState("missing");
    return saved;
  }
  return <OpenedInvitation data={invitation} token={token} lang={lang} onReply={saveReply} />;
}

function Decline({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={s.secondary}
      name="decision"
      value="decline"
      formNoValidate
      disabled={pending}
    >
      {label}
    </button>
  );
}

function OpenedInvitation({
  data,
  token,
  lang,
  onReply,
}: {
  data: Details;
  token: string;
  lang: Locale;
  onReply: (form: FormData) => Promise<boolean>;
}) {
  const so = lang === "so",
    t = copy[lang];
  const [photo, setPhoto] = useState<string>();
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [count, setCount] = useState<string>();
  const [requested, setRequested] = useState<string>();
  const template = findTemplate(data.edition.template)!;

  useEffect(() => {
    if (!data.has_photo) return;
    const controller = new AbortController();
    let url: string | undefined;
    fetch(`/${lang}/i/photo`, {
      method: "POST",
      body: token,
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (blob && !controller.signal.aborted) {
          url = URL.createObjectURL(blob);
          setPhoto(url);
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [data.has_photo, lang, token]);

  async function reply(form: FormData) {
    try {
      const saved = await onReply(form);
      setFeedback(saved);
      if (saved) {
        setCount(undefined);
        setRequested(undefined);
      }
    } catch {
      setFeedback(false);
    }
  }

  function download() {
    const content = invitationFile({
      title: data.design.headline || data.title,
      guest: data.guest,
      when: data.starts_at,
      timezone: data.timezone,
      venue: data.venue,
      message: data.design.message,
      paper: template.paper,
      ink: template.ink,
      lang,
    });
    const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "casuum-invitation.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className={g.guest}>
      <button
        className={g.jump}
        onClick={() => document.getElementById(data.pass ? "pass" : "reply")?.focus()}
      >
        {data.pass ? (so ? "Kaarka gelitaanka" : "Your entry pass") : so ? "Jawaab" : "Reply"}
        <ArrowDown size={16} aria-hidden />
      </button>
      <div className={g.art}>
        <Invitation template={template} design={data.design} event={data} photo={photo} />
      </div>
      <div className={g.reply} tabIndex={-1} id="reply">
        <p>{so ? "Ku socota" : "Especially for"}</p>
        <h1 className={s.heading}>{data.guest}</h1>
        <p className={s.intro}>
          {eventDate(data.starts_at, lang, data.timezone, {
            dateStyle: "long",
            timeStyle: "short",
          })}{" "}
          · {data.permitted.toLocaleString(lang)} {so ? "qof" : "invited"}
        </p>
        {data.reply === "pending" && !data.repliesClosed && (
          <h2 className={s.sectionTitle}>{so ? "Ma imanaysaa?" : "Can you join us?"}</h2>
        )}
        {data.reply !== "pending" && (
          <p className={s.notice} role="status">
            {data.reply === "accepted"
              ? (so ? "La xaqiijiyay" : "Confirmed") + " · " + data.attending.toLocaleString(lang)
              : so
                ? "Ma imanaysid"
                : "You’ve declined"}
          </p>
        )}
        {data.requested > 0 && (
          <p>
            {so
              ? "Codsiga kuraasta waa la sugayaa."
              : "Your request for extra places is awaiting review."}
          </p>
        )}
        {data.extra_decision === "approved" && (
          <p>
            {so ? "Kuraasta dheeraadka ah waa la oggolaaday." : "Your extra places were approved."}
            {data.attending < data.permitted &&
              (so
                ? " Cusbooneysii jawaabtaada."
                : " Update your reply with the new number coming.")}
          </p>
        )}
        {data.extra_decision === "declined" && (
          <p>
            {so ? "Codsiga kuraasta lama oggolaan." : "Your request for extra places was declined."}
          </p>
        )}
        {data.pass && <EntryPass key={data.pass} pass={data.pass} lang={lang} />}
        {data.reply !== "pending" && !data.repliesClosed && (
          <h2 className={s.sectionTitle}>{so ? "Beddel jawaabta" : "Change your reply"}</h2>
        )}
        {data.repliesClosed ? (
          <p>{so ? "Waqtigii jawaabtu wuu dhammaaday." : "Replies have closed."}</p>
        ) : (
          <form className={s.form} action={reply}>
            {data.deadline && (
              <p>
                {so ? "Ka jawaab ka hor" : "Reply by"}{" "}
                {eventDate(data.deadline, lang, data.timezone, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            )}
            <PeopleCount
              label={so ? "Immisa qof ayaa imanaya?" : "How many will attend?"}
              lang={lang}
              name="count"
              max={data.permitted}
              value={count ?? String(data.attending || 1)}
              onChange={setCount}
            />
            <details open={data.requested > 0 || undefined}>
              <summary className={s.quiet}>
                {so ? "Codso kuraas dheeraad ah" : "Ask for extra places"}
              </summary>
              <label className={s.field}>
                {so ? "Kuraas dheeraad ah" : "Extra places requested"}
                <input
                  type="number"
                  inputMode="numeric"
                  name="extra"
                  min={0}
                  max={100}
                  value={requested ?? String(data.requested)}
                  onChange={(event) => setRequested(event.target.value)}
                />
              </label>
            </details>
            <div className={s.actions}>
              <SubmitButton>{so ? "Kaydi jawaabta" : "Save reply"}</SubmitButton>
              <Decline label={so ? "Ma iman karo" : "I can’t come"} />
            </div>
          </form>
        )}
        {feedback !== null && (
          <Notice error={!feedback}>
            {feedback
              ? t.updated
              : data.repliesClosed
                ? so
                  ? "Waqtigii jawaabtu wuu dhammaaday."
                  : "Replies have closed."
                : t.failed}
          </Notice>
        )}
        <button className={s.quiet} type="button" onClick={download}>
          {so ? "Soo dejiso casuumaadda" : "Download invitation"}
        </button>
      </div>
    </main>
  );
}

function EntryPass({ pass, lang }: { pass: string; lang: Locale }) {
  const so = lang === "so",
    [qr, setQr] = useState(""),
    [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    import("qrcode")
      .then(({ toDataURL }) =>
        toDataURL("casuum:entry:" + pass, { width: 256, margin: 4, errorCorrectionLevel: "M" }),
      )
      .then((url) => {
        if (active) setQr(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [pass]);
  return (
    <section className={g.pass} id="pass" tabIndex={-1}>
      <h2 className={s.sectionTitle}>{so ? "Kaarka gelitaanka" : "Your entry pass"}</h2>
      {qr && (
        <Image
          src={qr}
          unoptimized
          width={256}
          height={256}
          alt={so ? "Koodhka gelitaanka" : "Entry QR code"}
        />
      )}
      <p>
        {error
          ? so
            ? "Sheeg magacaaga markaad timaaddo."
            : "Give your name at the door."
          : so
            ? "Tus kaarkan albaabka."
            : "Show this pass at the door."}
      </p>
    </section>
  );
}
