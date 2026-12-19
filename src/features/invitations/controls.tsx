import { useState } from "react";
import { Lock, Unlock, Copy, Trash2, ArrowDown, ArrowUp } from "lucide-react";
import {
  assets,
  fields,
  fonts,
  masks,
  clamp,
  type Board,
  type Layer,
  type Design,
  type Asset,
} from "./document";
import { Art } from "./art";
import { pairs, palettes } from "./compositions";
import { contrast } from "./geometry";
import s from "./studio.module.css";

export const fieldNames = {
  title: "Cinwaan",
  date: "Taariikh",
  time: "Waqti",
  message: "Farriin",
  guest: "Marti",
  venue: "Goob",
  occasion: "Nooca",
};
export const layerName = (l: Layer, so: boolean) =>
  l.art && l.kind === "art"
    ? assets[l.art][so ? 2 : 1]
    : l.field
      ? so
        ? fieldNames[l.field]
        : l.field
      : l.kind === "photo"
        ? so
          ? "Sawir"
          : "Photo"
        : l.text || (so ? "Qoraal" : "Text");
export function Color({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className={s.tint}>
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      {label}
    </label>
  );
}
export function Amount({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const [raw, edit] = useState<string>();
  return (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={raw ?? Number(value.toFixed(2))}
        onChange={(e) => {
          edit(e.target.value);
          if (e.target.value !== "") onChange(clamp(Number(e.target.value), min, max));
        }}
        onBlur={() => edit(undefined)}
      />
    </label>
  );
}
export function Paint({
  so,
  color,
  gradient,
  angle,
  change,
}: {
  so: boolean;
  color: string;
  gradient?: string;
  angle?: number;
  change: (c: { color?: string; gradient?: string; angle?: number }) => void;
}) {
  return (
    <div className={s.row}>
      <Color label={so ? "Midab" : "Color"} value={color} onChange={(color) => change({ color })} />
      <button
        aria-pressed={!!gradient}
        onClick={() => change({ gradient: gradient ? undefined : "#ffe193" })}
      >
        {so ? "Laba midab" : "Gradient"}
      </button>
      {gradient && (
        <>
          <Color
            label={so ? "Dhammaad" : "End"}
            value={gradient}
            onChange={(gradient) => change({ gradient })}
          />
          <Amount
            label={so ? "Xagal" : "Angle"}
            min={-360}
            max={360}
            value={angle ?? 90}
            onChange={(angle) => change({ angle })}
          />
        </>
      )}
    </div>
  );
}
export function Library({
  so,
  insert,
  restyle,
  pair,
}: {
  so: boolean;
  insert: (kind: Layer["kind"], extra?: Partial<Layer>) => void;
  restyle: (p: (typeof palettes)[number]) => void;
  pair: (p: (typeof pairs)[number]) => void;
}) {
  const [query, search] = useState("");
  const match = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  const art = (Object.keys(assets) as Asset[]).filter((k) => match(assets[k].join(" ")));
  const colors = palettes.filter((p) => match("palette colors midab " + p[0]));
  const faces = pairs.filter((p) => match("font pairing far " + p.join(" ")));
  return (
    <>
      <input
        type="search"
        aria-label={so ? "Raadi" : "Search library"}
        placeholder={so ? "Raadi sawir, far ama midab" : "Search flowers, stickers, fonts…"}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className={s.row}>
        <button
          className={s.action}
          onClick={() => insert("text", { text: so ? "Qoraal" : "Your text" })}
        >
          + {so ? "Qoraal" : "Add text"}
        </button>
        <button onClick={() => insert("photo")}>+ {so ? "Jir sawir" : "Photo frame"}</button>
      </div>
      <div className={s.library}>
        {art.map((k) => (
          <button key={k} onClick={() => insert("art", { art: k })}>
            <svg width="58" height="58" color="#953a49" aria-hidden>
              <Art name={k} w={58} h={58} fill="currentColor" />
            </svg>
            {assets[k][so ? 2 : 1]}
          </button>
        ))}
      </div>
      {!!colors.length && <h3>{so ? "Midabbo is leh" : "Color palettes"}</h3>}
      <div className={s.row}>
        {colors.map((p) => (
          <button key={p[0]} onClick={() => restyle(p)} aria-label={p[0]} title={p[0]}>
            {p.slice(1).map((color) => (
              <i key={color} style={{ background: color }} />
            ))}
          </button>
        ))}
      </div>
      {!!faces.length && <h3>{so ? "Faraha is leh" : "Font pairings"}</h3>}
      {faces.map(([a, b], i) => (
        <button className={s.pair} key={i} onClick={() => pair([a, b] as (typeof pairs)[number])}>
          <span style={{ fontFamily: "Print" + a.replace(" ", "") }}>{a}</span> +{" "}
          <span style={{ fontFamily: "Print" + b.replace(" ", "") }}>{b}</span>
        </button>
      ))}
      {!art.length && !colors.length && !faces.length && (
        <p>{so ? "Isku day eray kale" : "Try another search."}</p>
      )}
    </>
  );
}

type Props = {
  multiple: boolean;
  so: boolean;
  l: Layer;
  board: Board;
  design: Design;
  patch: (v: Partial<Layer>) => void;
  change: (v: Partial<Design>) => void;
  duplicate: () => void;
  remove: () => void;
  lock: () => void;
  reorder: (by: number) => void;
  fixed: boolean;
};
export function Inspector({
  multiple,
  so,
  l,
  board,
  design,
  patch,
  change,
  duplicate,
  remove,
  lock,
  reorder,
  fixed,
}: Props) {
  const tr = (en: string, som: string) => (so ? som : en);
  const amount = (
    key: keyof Layer,
    label: string,
    min: number,
    max: number,
    fallback = 0,
    step = 1,
  ) => (
    <Amount
      label={label}
      value={Number(l[key] ?? fallback)}
      min={min}
      max={max}
      step={step}
      onChange={(v) => patch({ [key]: v })}
    />
  );
  const toggle = (key: "italic" | "caps" | "underline", label: string) => (
    <button aria-pressed={!!l[key]} onClick={() => patch({ [key]: !l[key] })}>
      {label}
    </button>
  );
  const issue = contrast(l.color, board.paper) < 3;
  return (
    <>
      <div className={s.row}>
        <strong>{multiple ? tr("Selection", "Xulasho") : layerName(l, so)}</strong>
        <button aria-label={fixed ? tr("Unlock", "Fur") : tr("Lock", "Xir")} onClick={lock}>
          {fixed ? <Lock size={17} /> : <Unlock size={17} />}
        </button>
        {!fixed && (
          <>
            <button aria-label={tr("Move forward", "Hore u soo saar")} onClick={() => reorder(1)}>
              <ArrowUp size={17} />
            </button>
            <button aria-label={tr("Move backward", "Dib u dhig")} onClick={() => reorder(-1)}>
              <ArrowDown size={17} />
            </button>
            <button aria-label={tr("Duplicate", "Nuqul")} onClick={duplicate}>
              <Copy size={17} />
            </button>
            <button aria-label={tr("Delete", "Tirtir")} onClick={remove}>
              <Trash2 size={17} />
            </button>
          </>
        )}
      </div>
      {!fixed && !multiple && (
        <>
          {l.kind === "text" && (
            <>
              <label>
                {tr("Text source", "Isha qoraalka")}
                <select
                  value={l.field ?? ""}
                  onChange={(e) =>
                    patch({ field: (e.target.value || undefined) as Layer["field"] })
                  }
                >
                  <option value="">{tr("Custom text", "Qoraal gaar ah")}</option>
                  {fields.map((f) => (
                    <option key={f} value={f}>
                      {so ? fieldNames[f] : f}
                    </option>
                  ))}
                </select>
              </label>
              {(!l.field || l.field === "title" || l.field === "message") && (
                <label>
                  {tr("Text", "Qoraal")}
                  <textarea
                    maxLength={l.field === "title" ? 150 : l.field ? 360 : 500}
                    value={
                      (l.field === "title"
                        ? design.headline
                        : l.field === "message"
                          ? design.message
                          : l.text) ?? ""
                    }
                    onChange={(e) =>
                      l.field
                        ? change({ [l.field === "title" ? "headline" : "message"]: e.target.value })
                        : patch({ text: e.target.value })
                    }
                  />
                </label>
              )}
              <div className={s.row}>
                <label>
                  {tr("Font", "Far")}
                  <select
                    value={l.font ?? "DM Sans"}
                    onChange={(e) => patch({ font: e.target.value as Layer["font"] })}
                  >
                    {fonts.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                {amount("size", tr("Size", "Cabbir"), 4, 400, 32)}
                {amount("weight", tr("Weight", "Dhumuc"), 400, 700, 500, 100)}
              </div>
              <div className={s.row}>
                {toggle("italic", tr("Italic", "Janjeer"))}
                {toggle("underline", tr("Underline", "Hoos ka xarriiq"))}
                {toggle("caps", "ABC")}
              </div>
              <div className={s.row}>
                <label>
                  {tr("Align", "Safka")}
                  <select
                    value={l.align ?? "middle"}
                    onChange={(e) => patch({ align: e.target.value as Layer["align"] })}
                  >
                    <option value="start">{tr("Left", "Bidix")}</option>
                    <option value="middle">{tr("Center", "Dhexe")}</option>
                    <option value="end">{tr("Right", "Midig")}</option>
                  </select>
                </label>
                {amount("tracking", tr("Letters", "Xarfo"), -5, 25, 0, 0.5)}
                {amount("leading", tr("Lines", "Sadar"), 0.7, 2, 1.12, 0.05)}
              </div>
              <p>
                {issue
                  ? tr(
                      "Low contrast on this paper. Try darker ink or lighter paper.",
                      "Midabka qoraalka beddel si loo akhriyo.",
                    )
                  : tr(
                      "Type shrinks to fit. Enlarge the box for longer messages.",
                      "Ballaarso sanduuqa si aad qoraal dheer u geliso.",
                    )}
              </p>
            </>
          )}
          {l.kind === "photo" ? (
            <>
              <p>
                {tr("Use Photo in Design to replace the picture.", "Sawirka ka beddel Naqshadda.")}
              </p>
              {!!design.gallery?.length && (
                <label>
                  {tr("Photo source", "Sawirka")}
                  <select
                    value={l.slot ?? ""}
                    onChange={(e) =>
                      patch({ slot: e.target.value === "" ? undefined : Number(e.target.value) })
                    }
                  >
                    <option value="">{tr("Cover photo", "Sawirka hore")}</option>
                    {design.gallery.map((path, i) => (
                      <option key={path} value={i}>
                        {tr("Gallery", "Sawir")} {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                {tr("Frame", "Jir")}
                <select
                  value={l.mask ?? "square"}
                  onChange={(e) => patch({ mask: e.target.value as Layer["mask"] })}
                >
                  {masks.map((m, i) => (
                    <option key={m} value={m}>
                      {so ? ["Afar gees", "Wareegsan", "Goobo", "Qaanso", "Wadne"][i] : m}
                    </option>
                  ))}
                </select>
              </label>
              <div className={s.row}>
                {amount("zoom", tr("Crop", "Jar"), 1, 5, 1, 0.1)}
                {amount("cropX", tr("Across", "Dhinac"), 0, 1, 0.5, 0.05)}
                {amount("cropY", tr("Down", "Hoos"), 0, 1, 0.5, 0.05)}
              </div>
            </>
          ) : (
            l.art !== "grain" && (
              <Paint so={so} color={l.color} gradient={l.gradient} angle={l.angle} change={patch} />
            )
          )}
          <label>
            {tr("Opacity", "Muuqaalka")} {Math.round((l.opacity ?? 1) * 100)}%
            <input
              type="range"
              value={l.opacity ?? 1}
              min="0"
              max="1"
              step=".01"
              onChange={(e) => patch({ opacity: Number(e.target.value) })}
            />
          </label>
          <details>
            <summary>{tr("Position & size", "Goob iyo cabbir")}</summary>
            <div className={s.row}>
              {amount("x", "X", -1200, 1200)}
              {amount("y", "Y", -1200, 1200)}
              {amount("rotation", tr("Rotate", "Wareeji"), -360, 360)}
            </div>
            <div className={s.row}>
              {amount("w", tr("Width", "Ballac"), 1, 2000)}
              {amount("h", tr("Height", "Dherer"), 1, 2000)}
            </div>
            <div className={s.row}>
              {[tr("Left", "Bidix"), tr("Center", "Dhexe"), tr("Right", "Midig")].map((v, i) => (
                <button key={v} onClick={() => patch({ x: 30 + ((540 - l.w) * i) / 2 })}>
                  {v}
                </button>
              ))}
            </div>
            <div className={s.row}>
              {[tr("Top", "Kor"), tr("Middle", "Bartamaha"), tr("Bottom", "Hoos")].map((v, i) => (
                <button key={v} onClick={() => patch({ y: 30 + ((780 - l.h) * i) / 2 })}>
                  {v}
                </button>
              ))}
            </div>
          </details>
          <details>
            <summary>{tr("Border, shadow & movement", "Xuduud, hoos iyo dhaqdhaqaaq")}</summary>
            <div className={s.row}>
              <button
                aria-pressed={!!l.border}
                onClick={() => patch({ border: l.border ? undefined : "#17151f" })}
              >
                {tr("Border", "Xuduud")}
              </button>
              {l.border && (
                <>
                  <Color
                    label={tr("Line", "Xariiq")}
                    value={l.border}
                    onChange={(border) => patch({ border })}
                  />
                  {amount("stroke", tr("Width", "Ballac"), 0, 40, 3)}
                </>
              )}
            </div>
            <div className={s.row}>
              <button
                aria-pressed={!!l.shadow}
                onClick={() => patch({ shadow: l.shadow ? undefined : "#17151f" })}
              >
                {tr("Shadow", "Hoos")}
              </button>
              {l.shadow && (
                <>
                  <Color
                    label={tr("Tint", "Midab")}
                    value={l.shadow}
                    onChange={(shadow) => patch({ shadow })}
                  />
                  {amount("blur", tr("Blur", "Ceeryaamo"), 0, 24, 6)}
                  {amount("offset", tr("Offset", "Fogaanta"), -40, 40, 5)}
                </>
              )}
            </div>
            <label>
              {tr("Animation", "Dhaqdhaqaaq")}
              <select
                value={l.motion ?? "still"}
                onChange={(e) => patch({ motion: e.target.value as Layer["motion"] })}
              >
                {["still", "float", "swing", "appear"].map((m, i) => (
                  <option value={m} key={m}>
                    {so ? ["Joog", "Sabbee", "Lul", "Soo bax"][i] : m}
                  </option>
                ))}
              </select>
            </label>
          </details>
        </>
      )}
    </>
  );
}
