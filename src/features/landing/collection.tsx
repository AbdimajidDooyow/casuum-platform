import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Download,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MessageCircle,
  QrCode,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { Invitation } from "@/features/invitations/invitation";
import { templates, type Template } from "@/features/invitations/catalog";
import { usePostcard } from "./postcard";
import { words } from "./text";
import s from "./collection.module.css";

export type Sample = { template: Template; fromHero?: boolean };
type Props = { lang: Locale; onPreview: (sample: Sample) => void };

const events = {
  wedding: ["Hodan & Ali", "Muqdisho"],
  engagement: ["Sahra & Yusuf", "Hargeysa"],
  birthday: ["Idil • 21", "Kismaayo"],
  graduation: ["Abdi Nur", "Boosaaso"],
  dinner: ["Casho", "Berbera"],
  conference: ["Hal-abuur", "Garoowe"],
  corporate: ["Kulanka", "Baydhabo"],
  other: ["Reer Nuur", "Marka"],
};

function Card({ template, lang, guest }: { template: Template; lang: Locale; guest?: string }) {
  const [title, venue] = events[template.occasion];
  return (
    <Invitation
      template={template}
      event={{
        title,
        venue,
        locale: lang,
        starts_at: "2027-07-16T14:00:00Z",
        timezone: "Africa/Mogadishu",
      }}
      design={{ message: guest ? words[lang].dear + " " + guest : undefined }}
    />
  );
}

// Show different occasions side by side without changing the studio catalog.
const first = ["garden-letter", "silk-knot", "the-commencement"];
const last = ["ribbon-day", "night-garden"];
const order = (key: string) =>
  first.includes(key) ? first.indexOf(key) - first.length : last.indexOf(key) + 1;
const collection = [...templates].sort((a, b) => order(a.key) - order(b.key));
const cycle = (index: number) => (index + templates.length) % templates.length;

export function Collection({ lang, onPreview }: Props) {
  const t = words[lang];
  const [current, setCurrent] = useState(0);
  const firstTouch = useRef({ x: 0, y: 0 });
  const swiped = useRef(false);
  const move = (amount: number) => setCurrent((i) => cycle(i + amount));
  const active = collection[current];

  return (
    <section id="invitations" aria-labelledby="gallery-title" className={s.gallery}>
      <h2 id="gallery-title">
        {t.browse[0]} <em>{t.browse[1]}</em>
      </h2>
      <p>{t.collection}</p>
      <div
        className={s.fan}
        onTouchStart={(e) => {
          firstTouch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          swiped.current = false;
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - firstTouch.current.x;
          const dy = e.changedTouches[0].clientY - firstTouch.current.y;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
            swiped.current = true;
            move(dx > 0 ? -1 : 1);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const fan = e.currentTarget;
            move(e.key === "ArrowLeft" ? -1 : 1);
            requestAnimationFrame(() =>
              fan
                .querySelector<HTMLButtonElement>('button[tabindex="0"]')
                ?.focus({ preventScroll: true }),
            );
          }
        }}
      >
        {[-2, -1, 0, 1, 2].map((pos) => {
          const item = collection[cycle(current + pos)];
          return (
            <div
              key={item.key}
              className={s.design}
              style={{ "--pos": pos, "--distance": Math.abs(pos) } as CSSProperties}
              aria-hidden={pos !== 0}
            >
              <Card template={item} lang={lang} />
              <button
                type="button"
                aria-label={t.preview + " " + item.name}
                tabIndex={pos === 0 ? 0 : -1}
                aria-haspopup="dialog"
                onPointerDown={() => {
                  swiped.current = false;
                }}
                onClick={(e) => {
                  if (!swiped.current || e.detail === 0) {
                    if (pos !== 0) setCurrent(cycle(current + pos));
                    onPreview({ template: item });
                  }
                }}
              />
            </div>
          );
        })}
      </div>
      <div className={s.controls}>
        <button type="button" aria-label={t.before} onClick={() => move(-1)}>
          <ArrowLeft />
        </button>
        <div aria-live="polite" aria-atomic="true">
          <strong>{active.name}</strong>
          <span>
            {copy[lang].kinds[active.occasion]} · {current + 1} / {templates.length}
          </span>
        </div>
        <button type="button" aria-label={t.next} onClick={() => move(1)}>
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}

export function Preview({
  lang,
  sample,
  onDismiss,
}: {
  lang: Locale;
  sample: Sample;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [reply, setReply] = useState<"yes" | "no" | null>(null);
  const t = words[lang];
  const guest = name.trim() || t.defaultName;
  const { template, fromHero } = sample;
  function respond(value: typeof reply) {
    setReply(value);
    requestAnimationFrame(() =>
      dialog.current?.querySelector<HTMLElement>("#sample-title")?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const postcard = usePostcard(reply === "yes" ? guest : null, dialog);
  function dismiss() {
    dialog.current?.close();
    onDismiss();
  }
  const share = new URL("/", window.location.origin);
  share.hash = "design=" + template.key + "&lang=" + lang;
  return (
    <dialog
      ref={dialog}
      className={s.dialog}
      data-letter={!!fromHero}
      aria-labelledby="sample-title"
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div className={s.preview}>
        <button className={s.close} type="button" aria-label={t.close} onClick={dismiss}>
          <X size={21} />
        </button>
        <div className={s.proof}>
          <div aria-hidden={reply === "yes" && !!postcard}>
            <Card template={template} lang={lang} guest={guest} />
          </div>
          {reply === "yes" && postcard && (
            <div
              className={s.postcard}
              role="img"
              aria-label={"Soo dhawoow, " + guest}
              style={{ backgroundImage: "url(" + postcard + ")" }}
            />
          )}
        </div>
        <div className={s.tools}>
          <p className={s.kicker}>
            {t.sample} · {template.name}
          </p>
          <div aria-live="polite">
            <h2 tabIndex={-1} id="sample-title">
              {reply === "yes" ? t.welcome : reply === "no" ? t.regrets : t.prompt}
            </h2>
            {reply === "yes" && (
              <div className={s.pass}>
                <div>
                  <b>{guest}</b>
                  <br />
                  {t.pass}
                </div>
                <QrCode size={54} aria-hidden />
              </div>
            )}
          </div>
          {reply === "yes" && postcard && (
            <a className={s.save} href={postcard} download="casuum.jpg">
              <Download size={17} aria-hidden />
              {t.save}
            </a>
          )}
          {reply ? (
            <button className={s.change} onClick={() => respond(null)}>
              {t.change}
            </button>
          ) : (
            <>
              <label htmlFor="guest">{t.name}</label>
              <input
                id="guest"
                maxLength={32}
                autoComplete="off"
                value={name}
                placeholder={t.defaultName}
                onChange={(e) => setName(e.target.value)}
              />
              <div className={s.respond}>
                <button type="button" onClick={() => respond("yes")}>
                  {t.accept}
                </button>
                <button type="button" onClick={() => respond("no")}>
                  {t.decline}
                </button>
              </div>
            </>
          )}
          <p className={s.disclaimer}>{t.test}</p>
          <a
            className={s.share}
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(t.message + " · " + template.name + " " + share.href)
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} aria-hidden />
            {t.share} <ArrowUpRight size={17} aria-hidden />
          </a>
        </div>
      </div>
    </dialog>
  );
}
