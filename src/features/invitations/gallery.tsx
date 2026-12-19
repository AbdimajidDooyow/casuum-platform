import { useState, useEffect, useMemo, useRef, memo, useDeferredValue } from "react";
import { Maximize2, FilePlus2, X, Check } from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { galleryCopy, somaliStyles } from "@/i18n/gallery";
import { collections, type Template, type Design, type Occasion } from "./catalog";
import type { Style } from "./families";
import type { InvitationEvent } from "./invitation";
import { createBoard, withPhoto } from "./compositions";
import { Print } from "./print";
import s from "./gallery.module.css";

type Proof = {
  event: InvitationEvent & { occasion: Occasion };
  template: Template;
  photo?: string;
  headline?: string;
  message?: string;
  showVenue?: boolean;
};

const Thumbnail = memo(function Thumbnail({
  template,
  event,
  photo,
  headline,
  message,
  showVenue,
}: Proof) {
  const board = useMemo(() => {
    const b = createBoard(template);
    return photo ? withPhoto(b) : b;
  }, [template, photo]);
  return <Print {...{ template, event, photo }} design={{ board, headline, message, showVenue }} />;
});

type GalleryProps = Proof & {
  design: Design;
  lang: Locale;
  choose: (t?: Template) => void;
  paused: string[];
};
type Groups = ReturnType<typeof collections>;

function Results({
  groups,
  lang,
  template,
  event,
  photo,
  headline,
  message,
  showVenue,
  choose,
}: Proof & {
  groups: Groups;
  lang: Locale;
  choose: (t: Template) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const root = list.current!;
    const cards = root.querySelectorAll<HTMLElement>("[data-template]");
    if (!window.IntersectionObserver) {
      queueMicrotask(() =>
        setVisible(new Set(Array.from(cards, (node) => node.dataset.template!))),
      );
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setVisible((prev) => {
          const next = new Set(prev);
          for (const entry of entries) {
            const key = (entry.target as HTMLElement).dataset.template!;
            if (entry.isIntersecting) next.add(key);
            else next.delete(key);
          }
          return next;
        });
      },
      { root, rootMargin: "200px 0px" },
    );
    cards.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [groups]);
  return (
    <div ref={list} className={s.results} role="group" aria-label={galleryCopy[lang].title}>
      {groups.map(({ style, items }) => (
        <section key={style}>
          <h3>{lang === "so" ? somaliStyles[style] : style}</h3>
          <div className={s.grid}>
            {items.map((t) => (
              <button
                key={t.key}
                data-template={t.key}
                aria-pressed={template.key === t.key}
                aria-label={t.name}
                onClick={() => choose(t)}
              >
                <span className={s.stock} aria-hidden style={{ backgroundColor: t.paper }}>
                  {visible.has(t.key) && (
                    <Thumbnail template={t} {...{ event, photo, headline, message, showVenue }} />
                  )}
                  {t.key === template.key && (
                    <span className={s.selected}>
                      <Check size={15} />
                    </span>
                  )}
                </span>
                {t.name}
              </button>
            ))}
          </div>
        </section>
      ))}
      {!groups.length && <p>{galleryCopy[lang].none}</p>}
    </div>
  );
}
export function Gallery({ event, design, template, lang, photo, choose, paused }: GalleryProps) {
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const groups = useMemo(() => collections(event.occasion, paused), [event.occasion, paused]);
  const shown = useMemo(
    () => groups.filter((g) => !filter || g.style === filter),
    [groups, filter],
  );
  const message = useDeferredValue(design.message),
    headline = useDeferredValue(design.headline);
  const labels = galleryCopy[lang];
  const occasion = event.occasion === "other" ? labels.generic : copy[lang].kinds[event.occasion];
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const name = (style: Style) => (lang === "so" ? somaliStyles[style] : style);
  function apply(t?: Template) {
    if (expanded) dialog.current?.close();
    choose(t);
  }
  const scratch = (
    <button className={s.scratch} onClick={() => apply()}>
      <FilePlus2 size={17} />
      {labels.scratch}
    </button>
  );
  const picker = (
    <select value={filter} aria-label={labels.filter} onChange={(e) => setFilter(e.target.value)}>
      <option value="">
        {labels.all} ({count})
      </option>
      {groups.map(({ style, items }) => (
        <option key={style} value={style}>
          {name(style)} ({items.length})
        </option>
      ))}
    </select>
  );
  const results = (
    <Results
      key={filter}
      groups={shown}
      {...{ lang, event, photo, template, headline, message, showVenue: design.showVenue }}
      choose={apply}
    />
  );
  return (
    <div className={s.gallery}>
      <div className={s.header}>
        <h2>{occasion}</h2>
        {scratch}
      </div>
      <div className={s.tools}>
        {picker}
        <button
          aria-label={labels.expand}
          title={labels.expand}
          onClick={() => {
            setExpanded(true);
            dialog.current?.showModal();
          }}
        >
          <Maximize2 size={18} />
        </button>
      </div>
      {expanded ? <div className={s.results} /> : results}
      {template.style === "Photographic" && !photo && <p>{labels.photo}</p>}
      <dialog
        ref={dialog}
        className={s.modal}
        aria-label={labels.title}
        onClose={() => setExpanded(false)}
      >
        {expanded && (
          <>
            <div className={s.top}>
              <h2>
                {occasion} <span> / {labels.title}</span>
              </h2>
              {scratch}
              <button aria-label={labels.close} onClick={() => dialog.current?.close()}>
                <X size={21} />
              </button>
            </div>
            <div className={s.main}>
              <nav aria-label={labels.filter}>
                <button aria-pressed={!filter} onClick={() => setFilter("")}>
                  {labels.all}
                  <span>{count}</span>
                </button>
                {groups.map(({ style, items }) => (
                  <button
                    key={style}
                    aria-pressed={style === filter}
                    onClick={() => setFilter(style)}
                  >
                    {name(style)}
                    <span>{items.length}</span>
                  </button>
                ))}
              </nav>
              <div className={s.mobileFilter}>{picker}</div>
              {results}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
