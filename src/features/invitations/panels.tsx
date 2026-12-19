import { useState, memo, useMemo, useDeferredValue } from "react";
import { Advice } from "./assistance";
import Image from "next/image";
import { copy, type Locale } from "@/i18n/locale";
import { type Template, templates } from "./catalog";
import { type Board, type Design } from "./document";
import { styles, createBoard } from "./compositions";
import { Print } from "./print";
import { Color, Paint } from "./controls";
import type { InvitationEvent } from "./invitation";
import s from "./studio.module.css";

const Thumbnail = memo(function Thumbnail({
  template,
  event,
  headline,
}: {
  template: Template;
  event: InvitationEvent;
  headline?: string;
}) {
  const board = useMemo(
    () => ({ ...createBoard(template), occasion: event.occasion }),
    [template, event.occasion],
  );
  return (
    <span aria-hidden>
      <Print template={template} design={{ board, headline }} event={event} />
    </span>
  );
});
type Props = {
  design: Design;
  lang: Locale;
  update: (v: Partial<Board>) => void;
  change: (v: Partial<Design>) => void;
  upload: (f: File, gallery: boolean) => void;
};
export function Quick({
  design,
  lang,
  update,
  change,
  upload,
  template,
  choose,
  paused,
  event,
  reset,
  undoReset,
}: Props & {
  template: Template;
  choose: (t?: Template) => void;
  paused: string[];
  event: InvitationEvent;
  reset: () => void;
  undoReset?: () => void;
}) {
  const [filter, setFilter] = useState("");
  const headline = useDeferredValue(design.headline);
  const so = lang === "so",
    b = design.board!;
  const available = templates.filter(
    (v) =>
      !paused.includes(v.key) && (!filter || v.occasion === filter || styles[v.key] === filter),
  );
  return (
    <>
      <div className={s.row}>
        <h2>{so ? "Naqshad" : "Design"}</h2>
        <button onClick={() => choose()}>
          <span aria-hidden>+</span> {so ? "Bog madhan" : "Blank canvas"}
        </button>
      </div>
      <select
        aria-label={so ? "Kala saar" : "Filter designs"}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option value="">{so ? "Dhammaan" : "All occasions"}</option>
        {Object.entries(copy[lang].kinds).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
        <optgroup label={so ? "Qaab" : "Style"}>
          {Array.from(new Set(Object.values(styles)))
            .sort()
            .map((style) => (
              <option key={style}>{style}</option>
            ))}
        </optgroup>
      </select>
      <div className={s.choices} role="group" aria-label={so ? "Naqshadaha" : "Invitation designs"}>
        {available.map((t) => (
          <button
            key={t.key}
            aria-label={t.name}
            title={styles[t.key]}
            aria-pressed={t.key === template.key && !!b.layers.length}
            onClick={() => choose(t)}
          >
            <Thumbnail template={t} event={event} headline={headline} />
            {t.name}
          </button>
        ))}
      </div>
      {!available.length && <p>{so ? "Dooro nooc kale." : "Try another occasion."}</p>}
      <label>
        {so ? "Cinwaan" : "Invitation title"}
        <input
          maxLength={150}
          placeholder={event.title}
          value={design.headline ?? ""}
          onChange={(e) => change({ headline: e.target.value })}
        />
      </label>
      <label>
        {so ? "Farriin" : "Personal message"}
        <textarea
          maxLength={360}
          value={design.message ?? ""}
          onChange={(e) => change({ message: e.target.value })}
        />
      </label>
      <details>
        <summary>{so ? "Farta, midabka iyo goobta" : "Lettering, color and venue"}</summary>
        <label>
          {so ? "Farta" : "Lettering"}
          <select
            value={design.font ?? ""}
            onChange={(e) => {
              const font = e.target.value as Design["font"];
              change({
                font,
                board: {
                  ...b,
                  layers: b.layers.map((l) =>
                    l.kind === "text" && !l.locked
                      ? {
                          ...l,
                          font:
                            font === "classic"
                              ? "Cormorant"
                              : font === "sans"
                                ? "DM Sans"
                                : "Fraunces",
                        }
                      : l,
                  ),
                },
              });
            }}
          >
            <option disabled value="">
              {so ? "Naqshadda" : "Template fonts"}
            </option>
            <option value="editorial">{so ? "Qurxin" : "Editorial"}</option>
            <option value="classic">{so ? "Dhaqameed" : "Classic"}</option>
            <option value="sans">{so ? "Fudud" : "Simple"}</option>
          </select>
        </label>
        <Color
          label={so ? "Midabka qurxinta" : "Ornament color"}
          value={design.accent ?? template.ink}
          onChange={(accent) =>
            change({
              accent,
              board: {
                ...b,
                layers: b.layers.map((l) =>
                  l.kind === "art" && !l.locked && l.color !== b.paper
                    ? { ...l, color: accent }
                    : l,
                ),
              },
            })
          }
        />
        <label className={s.check}>
          <input
            type="checkbox"
            checked={design.showVenue !== false}
            onChange={(e) => change({ showVenue: e.target.checked })}
          />
          {so ? "Muuji goobta" : "Show venue"}
        </label>
      </details>
      <label>
        {so ? "Sawir (ugu badnaan 900 KB)" : "Photo (up to 900 KB)"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f, false);
            e.target.value = "";
          }}
        />
      </label>
      {design.asset && (
        <button
          onClick={() =>
            change({
              asset: undefined,
              board: {
                ...b,
                layers: b.layers.filter((l) => l.kind !== "photo" || l.slot !== undefined),
              },
            })
          }
        >
          {so ? "Ka saar sawirka" : "Remove photo"}
        </button>
      )}
      <Advice board={b} so={so} update={update} />
      <h3>{so ? "Warqad" : "Paper"}</h3>
      <Paint
        so={so}
        color={b.paper}
        gradient={b.gradient}
        angle={b.angle}
        change={({ color, ...v }) => update({ ...v, paper: color ?? b.paper })}
      />
      <div className={s.row}>
        <button onClick={reset}>{so ? "Soo celi naqshadda" : "Reset design"}</button>
        {undoReset && <button onClick={undoReset}>{so ? "Ka noqo" : "Undo reset"}</button>}
      </div>
    </>
  );
}
export function Delivery({
  design,
  lang,
  update,
  change,
  upload,
  photos,
}: Props & { photos: string[] }) {
  const so = lang === "so",
    b = design.board!;
  return (
    <>
      <h2>{so ? "Furitaanka" : "Opening the invitation"}</h2>
      <div className={s.row}>
        <Color
          label={so ? "Baqshad" : "Envelope"}
          value={b.envelope ?? "#643dfa"}
          onChange={(envelope) => update({ envelope })}
        />
        <Color
          label={so ? "Shaabad" : "Seal"}
          value={b.seal ?? "#fff4de"}
          onChange={(seal) => update({ seal })}
        />
      </div>
      <label>
        {so ? "Xarfaha shaabadda" : "Seal initials"}
        <input
          maxLength={5}
          value={b.monogram ?? "C"}
          onChange={(e) => update({ monogram: e.target.value })}
        />
      </label>
      <label>
        {so ? "Furitaanka" : "Opening animation"}
        <select
          value={b.opening ?? "lift"}
          onChange={(e) => update({ opening: e.target.value as Board["opening"] })}
        >
          {["lift", "unfold", "fade", "none"].map((v, i) => (
            <option key={v} value={v}>
              {so ? ["Kor", "Kala fur", "Muuji", "Midna"][i] : v}
            </option>
          ))}
        </select>
      </label>
      <label>
        {so ? "Muusig" : "Music"}
        <select
          value={b.music ?? "off"}
          onChange={(e) => update({ music: e.target.value as Board["music"] })}
        >
          <option value="off">{so ? "Dami" : "Off"}</option>
          <option value="bloom">Bloom</option>
          <option value="tide">Tide</option>
        </select>
      </label>
      <label className={s.check}>
        <input
          type="checkbox"
          checked={!!b.countdown}
          onChange={(e) => update({ countdown: e.target.checked })}
        />
        {so ? "Waqtiga ka haray" : "Show countdown"}
      </label>
      <label>
        {so ? "Sawirrada" : "Guest gallery"} ({photos.length}/6)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={photos.length >= 6}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f, true);
            e.target.value = "";
          }}
        />
      </label>
      <p>
        {so ? "Sawir kasta ilaa 900 KB." : "Up to 900 KB each. Guests can see every picture here."}
      </p>
      <div className={s.library}>
        {photos.map((url, i) => (
          <button
            key={url}
            onClick={() =>
              change({
                gallery: design.gallery?.filter((_, j) => i !== j),
                board: {
                  ...b,
                  layers: b.layers
                    .filter((l) => l.slot !== i)
                    .map((l) =>
                      l.slot !== undefined && l.slot > i ? { ...l, slot: l.slot - 1 } : l,
                    ),
                },
              })
            }
          >
            <Image unoptimized alt="" src={url} width={84} height={84} />
            {so ? "Ka saar" : "Remove"} {i + 1}
          </button>
        ))}
      </div>
    </>
  );
}
