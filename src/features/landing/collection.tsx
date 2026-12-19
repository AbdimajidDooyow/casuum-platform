import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Download,
  Check,
  Link2,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MessageCircle,
  QrCode,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { Invitation } from "@/features/invitations/invitation";
import type { Template } from "@/features/invitations/catalog";
import { createOriginalBoard, templates } from "@/features/invitations/originals";
import { usePostcard } from "./postcard";
import { words } from "./text";
import s from "./collection.module.css";

export type Sample = { template: Template };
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

const hasSampleCover = (key: string) =>
  ["garden-letter", "ribbon-day", "silk-knot", "the-commencement"].includes(key);
export function Card({
  template,
  lang,
  guest,
  cover = false,
}: {
  template: Template;
  lang: Locale;
  guest?: string;
  cover?: boolean;
}) {
  const [title, venue] = events[template.occasion];
  return (
    <div className={s.face} data-design={cover ? template.key : undefined}>
      <Invitation
        template={template}
        event={{
          title,
          venue,
          locale: lang,
          starts_at: "2027-07-16T14:00:00Z",
          timezone: "Africa/Mogadishu",
        }}
        design={{
          board: cover && hasSampleCover(template.key) ? undefined : createOriginalBoard(template),
          message: guest ? words[lang].dear + " " + guest : undefined,
        }}
      />
    </div>
  );
}

// Show different occasions side by side without changing the studio catalog.
const first = ["garden-letter", "silk-knot", "the-commencement"];
const last = ["night-garden", "ribbon-day"];
const order = (key: string) =>
  first.includes(key) ? first.indexOf(key) - first.length : last.indexOf(key) + 1;
const collection = [...templates].sort((a, b) => order(a.key) - order(b.key));
const cycle = (index: number) => (index + templates.length) % templates.length;

export function Collection({ lang, onPreview }: Props) {
  const t = words[lang];
  const [current, setCurrent] = useState(0);
  const fanRef = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; id: number } | null>(null);
  useEffect(() => {
    const fan = fanRef.current;
    if (!fan) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    function enable() {
      if (!motion.matches || !fan) return;
      void import("./fan-motion")
        .then(({ spread }) => {
          if (!disposed && motion.matches) cleanup = spread(fan);
        })
        .catch(() => {}); // Native gestures remain usable if the motion chunk fails.
    }
    enable();
    function toggle() {
      cleanup?.();
      enable();
    }
    motion.addEventListener("change", toggle);
    return () => {
      disposed = true;
      cleanup?.();
      motion.removeEventListener("change", toggle);
    };
  }, []);
  const swiped = useRef(false);
  const move = (amount: number) => setCurrent((i) => cycle(i + amount));
  const active = collection[current];

  return (
    <section id="invitations" aria-labelledby="gallery-title" className={s.gallery}>
      <h2 id="gallery-title" className="sr-only">
        {t.gallery}
      </h2>
      <p className={s.hint}>
        {t.browse}
        <svg aria-hidden="true" viewBox="0 0 77 40">
          <path
            d="M74 4Q58 23 29 20C6 18 20 6 25 17Q30 30 4 36m7-9-8 9 12 1"
            strokeWidth="1.65"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      </p>
      <div
        className={s.fan}
        ref={fanRef}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          origin.current = { x: e.clientX, id: e.pointerId };
          swiped.current = false;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const start = origin.current;
          if (!start || e.pointerId !== start.id) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > 7) swiped.current = true;
          if (swiped.current) {
            e.currentTarget.dataset.dragging = "true";
            e.currentTarget.style.setProperty(
              "--drag",
              Math.max(-200, Math.min(200, dx * 0.8)) + "px",
            );
          }
        }}
        onLostPointerCapture={(e) => {
          if (origin.current?.id !== e.pointerId) return;
          origin.current = null;
          delete e.currentTarget.dataset.dragging;
          e.currentTarget.style.removeProperty("--drag");
        }}
        onPointerUp={(e) => {
          if (origin.current?.id !== e.pointerId) return;
          const dx = e.clientX - origin.current.x;
          if (Math.abs(dx) > 40) move(dx > 0 ? -1 : 1);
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
              <Card cover template={item} lang={lang} />
              <button
                type="button"
                aria-label={t.preview + " " + item.name}
                tabIndex={pos === 0 ? 0 : -1}
                aria-haspopup="dialog"
                onPointerMove={(e) => {
                  if (e.pointerType !== "mouse" || origin.current) return;
                  const card = e.currentTarget.parentElement!;
                  const r = card.getBoundingClientRect();
                  card.style.setProperty(
                    "--rx",
                    (0.5 - (e.clientY - r.top) / r.height) * 16 + "deg",
                  );
                  card.style.setProperty(
                    "--ry",
                    ((e.clientX - r.left) / r.width - 0.5) * 20 + "deg",
                  );
                }}
                onPointerLeave={(e) => {
                  const card = e.currentTarget.parentElement!;
                  card.style.removeProperty("--rx");
                  card.style.removeProperty("--ry");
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

function DesignLink({ url, lang }: { url: string; lang: Locale }) {
  const t = words[lang];
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("ready"), 2500);
    return () => clearTimeout(timer);
  }, [status]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  return (
    <div className={s.copy}>
      <button type="button" onClick={copyLink}>
        {status === "copied" ? <Check size={18} /> : <Link2 size={18} />}
        <span aria-live="polite">{status === "copied" ? t.copied : t.copyLink}</span>
      </button>
      {status === "manual" && (
        <label role="status">
          {t.manual}
          <input
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </div>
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
  const { template } = sample;
  const [cover, setCover] = useState(false);
  const hasCover = hasSampleCover(template.key);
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
            <Card key={String(cover)} template={template} lang={lang} guest={guest} cover={cover} />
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
          {!reply && hasCover && (
            <button className={s.flip} type="button" onClick={() => setCover(!cover)}>
              {cover ? t.studio : t.cover}
            </button>
          )}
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
          <div className={s.sharing}>
            <DesignLink lang={lang} url={share.href} />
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
      </div>
    </dialog>
  );
}
