"use client";
import { useState, useEffect, useRef } from "react";
import { copy, type Locale } from "@/i18n/locale";
import { Notice } from "@/components/event-book";
import { templates, findTemplate, type Design } from "./catalog";
import { Invitation, type InvitationEvent } from "./invitation";
import { saveInvitation } from "./save";
import s from "@/components/event-book.module.css";
import studio from "./studio.module.css";

import { uploadPhoto } from "./photo";
import { Ornament } from "./ornament";
export function Studio({
  id,
  locale,
  event,
  paused,
  initialTemplate,
  initialDesign,
  editable,
}: {
  id: string;
  locale: Locale;
  event: InvitationEvent;
  paused: string[];
  initialTemplate: string;
  initialDesign: Design;
  editable: boolean;
}) {
  const so = locale === "so",
    t = copy[locale];
  const [key, setKey] = useState(initialTemplate),
    [design, setDesign] = useState(initialDesign);
  const [filter, setFilter] = useState(""),
    [status, setStatus] = useState<"draft" | "published" | "failed" | null>(null),
    [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<"mobile" | "desktop">("mobile");
  const template = findTemplate(key)!;
  const pausedDesign = paused.includes(key);
  const signature = JSON.stringify([key, design]);
  const saved = useRef(JSON.stringify([initialTemplate, initialDesign]));
  const queue = useRef(Promise.resolve());
  const revision = useRef(0);
  const [previous, setPrevious] = useState<{ key: string; design: Design } | null>(null);
  function change(update: Partial<Design>) {
    revision.current++;
    setDesign((d) => ({ ...d, ...update }));
    setStatus(null);
  }
  useEffect(() => {
    if (!editable || pausedDesign || pending || signature === saved.current) return;
    const current = revision.current;
    let canceled = false;
    const timer = setTimeout(() => {
      queue.current = queue.current
        .then(async () => {
          if (canceled || revision.current !== current) return;
          const ok = await saveInvitation(id, key, design, false);
          if (ok) saved.current = signature;
          if (!canceled && revision.current === current) setStatus(ok ? "draft" : "failed");
        })
        .catch(() => {
          if (!canceled) setStatus("failed");
        });
    }, 1000);
    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [design, editable, id, key, pausedDesign, pending, signature]);
  async function save(publish: boolean) {
    revision.current++;
    setPending(true);
    try {
      await queue.current;
      const ok = await saveInvitation(id, key, design, publish);
      if (ok) saved.current = signature;
      setStatus(ok ? (publish ? "published" : "draft") : "failed");
    } catch {
      setStatus("failed");
    } finally {
      setPending(false);
    }
  }
  async function photo(file: File) {
    if (file.size > 900000) {
      setStatus("failed");
      return;
    }
    const form = new FormData();
    form.set("photo", file);
    setPending(true);
    try {
      const path = await uploadPhoto(id, form);
      if (path) change({ asset: path });
      else setStatus("failed");
    } catch {
      setStatus("failed");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className={studio.layout}>
      <section
        className={studio.proof}
        aria-label={so ? "Muuqaalka casuumaadda" : "Invitation preview"}
      >
        <div
          className={studio.previewModes}
          role="group"
          aria-label={so ? "Cabbirka muuqaalka" : "Preview size"}
        >
          <button
            type="button"
            aria-pressed={preview === "mobile"}
            onClick={() => setPreview("mobile")}
          >
            {so ? "Moobil" : "Mobile"}
          </button>
          <button
            type="button"
            aria-pressed={preview === "desktop"}
            onClick={() => setPreview("desktop")}
          >
            {so ? "Kombiyuutar" : "Desktop"}
          </button>
        </div>
        <div
          className={studio.previewScroll}
          tabIndex={preview === "desktop" ? 0 : undefined}
          role="region"
          aria-label={so ? "Warqadda casuumaadda" : "Invitation canvas"}
        >
          <div className={preview === "mobile" ? studio.mobile : studio.desktop}>
            <Invitation
              template={template}
              event={event}
              design={design}
              photo={
                design.asset
                  ? `/${locale}/events/${id}/design/photo/${encodeURIComponent(design.asset.split("/").pop()!)}`
                  : undefined
              }
            />
          </div>
        </div>
      </section>
      <div>
        <fieldset disabled={!editable || pending} className={s.form}>
          <legend className={s.sectionTitle}>{so ? "Naqshadda" : "Design"}</legend>
          {pausedDesign && (
            <Notice error>
              {so
                ? "Naqshaddan waa la hakiyay. Dooro mid kale si aad u kaydiso."
                : "This design is paused. Pick another design to save your changes."}
            </Notice>
          )}
          <label className={s.field}>
            {so ? "Kala saar" : "Filter designs"}
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">{so ? "Dhammaan" : "All occasions"}</option>
              {Object.entries(t.kinds).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <div
            className={studio.choices}
            role="group"
            aria-label={so ? "Naqshadaha" : "Invitation designs"}
          >
            {templates
              .filter((v) => !paused.includes(v.key) && (!filter || v.occasion === filter))
              .map((v) => (
                <button
                  key={v.key}
                  type="button"
                  aria-pressed={v.key === key}
                  onClick={() => {
                    revision.current++;
                    setKey(v.key);
                    setStatus(null);
                  }}
                >
                  <span aria-hidden="true" style={{ background: v.paper, color: v.ink }}>
                    <Ornament motif={v.motif} />
                  </span>
                  {v.name}
                </button>
              ))}
          </div>
          <label className={s.field}>
            {so ? "Cinwaan" : "Invitation title"}
            <input
              maxLength={150}
              placeholder={event.title}
              value={design.headline || ""}
              onChange={(e) => change({ headline: e.target.value })}
            />
          </label>
          <label className={s.field}>
            {so ? "Farriin" : "Personal message"}
            <textarea
              maxLength={360}
              value={design.message || ""}
              onChange={(e) => change({ message: e.target.value })}
            />
          </label>
          <div className={s.fieldGroup}>
            <label className={s.field}>
              {so ? "Farta" : "Lettering"}
              <select
                value={design.font || "editorial"}
                onChange={(e) => change({ font: e.target.value as Design["font"] })}
              >
                <option value="editorial">{so ? "Qurxin" : "Editorial"}</option>
                <option value="classic">{so ? "Dhaqameed" : "Classic"}</option>
                <option value="sans">{so ? "Fudud" : "Simple"}</option>
              </select>
            </label>
            <label className={s.field}>
              {so ? "Midabka qurxinta" : "Ornament color"}
              <input
                type="color"
                value={design.accent || template.ink}
                onChange={(e) => change({ accent: e.target.value })}
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={design.showVenue !== false}
              onChange={(e) => change({ showVenue: e.target.checked })}
            />{" "}
            {so ? "Muuji goobta" : "Show venue"}
          </label>
          <label className={s.field}>
            {so ? "Sawir (ugu badnaan 900 KB)" : "Photo (up to 900 KB)"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void photo(file);
                e.target.value = "";
              }}
            />
          </label>
          {design.asset && (
            <button type="button" className={s.quiet} onClick={() => change({ asset: undefined })}>
              {so ? "Ka saar sawirka" : "Remove photo"}
            </button>
          )}
          <div className={s.actions}>
            <button
              className={s.quiet}
              type="button"
              onClick={() => {
                setPrevious({ key, design });
                revision.current++;
                setKey(initialTemplate);
                setDesign({});
                setStatus(null);
              }}
            >
              {so ? "Soo celi naqshadda" : "Reset design"}
            </button>
            {previous && (
              <button
                className={s.quiet}
                type="button"
                onClick={() => {
                  revision.current++;
                  setKey(previous.key);
                  setDesign(previous.design);
                  setPrevious(null);
                  setStatus(null);
                }}
              >
                {so ? "Ka noqo" : "Undo reset"}
              </button>
            )}
          </div>{" "}
          <div className={s.actions}>
            <button
              type="button"
              disabled={pausedDesign}
              className={s.secondary}
              onClick={() => save(false)}
            >
              {so ? "Kaydi qabyada" : "Save draft"}
            </button>
            <button
              type="button"
              disabled={pausedDesign}
              className={s.primary}
              onClick={() => save(true)}
            >
              {so ? "Daabac casuumaadda" : "Publish invitation"}
            </button>
          </div>
        </fieldset>
        {status && (
          <Notice error={status === "failed"}>
            {status === "failed"
              ? t.failed
              : status === "draft"
                ? t.updated
                : so
                  ? "Casuumaadda waa la daabacay."
                  : "Your invitation is published."}
          </Notice>
        )}
      </div>
    </div>
  );
}
