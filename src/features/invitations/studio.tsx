"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Undo2,
  Redo2,
  Minus,
  Plus,
  Monitor,
  Smartphone,
  Eye,
  Download,
  Layers,
  Shapes,
  Send,
  SwatchBook,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { copy, type Locale } from "@/i18n/locale";
import { findTemplate, scratch, type Template, type Occasion } from "./catalog";
import { type Board, type Layer, type Design, photoUrl, clamp } from "./document";
import { Invitation, type InvitationEvent } from "./invitation";
import { Canvas } from "./canvas";
import { SelectionSize } from "./assistance";
import { Quick, Delivery } from "./panels";
import { Inspector, Library, layerName } from "./controls";
import { useDraft } from "./use-draft";
import { createBoard, withPhoto, palettes, pairs } from "./compositions";
import { locked, members } from "./geometry";
import { uploadPhoto } from "./photo";
import { GuestPreview } from "@/features/guest-invitation/guest";
import s from "./studio.module.css";

type Props = {
  user: string;
  revision: number;
  id: string;
  locale: Locale;
  event: InvitationEvent & { occasion: Occasion };
  paused: string[];
  initialTemplate: string;
  initialDesign: Design;
  editable: boolean;
};
const tabs = [
  ["Design", "Naqshad", SwatchBook],
  ["Add", "Ku dar", Shapes],
  ["Layers", "Lakabyo", Layers],
  ["Edit", "Beddel", SlidersHorizontal],
  ["Guest", "Marti", Send],
] as const;

export function Studio({
  id,
  user,
  revision,
  locale,
  event,
  paused,
  initialTemplate,
  initialDesign,
  editable,
}: Props) {
  const so = locale === "so",
    t = copy[locale],
    tr = (en: string, som: string) => (so ? som : en);
  const draft = useDraft(
    { key: initialTemplate, design: initialDesign },
    id,
    user,
    revision,
    editable,
    paused,
  );
  const {
    current: { key, design },
    pending,
    status,
    commit,
    report,
  } = draft;
  const template = findTemplate(key)!;
  const board = design.board;
  const [ids, select] = useState<string[]>([]),
    [tab, open] = useState(0);
  const [zoom, scale] = useState(1),
    [desktop, wide] = useState(false),
    [safe, guide] = useState(false),
    [magnet, snap] = useState(true);
  const [show, preview] = useState(false),
    [reset, setReset] = useState(false);
  const [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const layers = board?.layers ?? [];
  const selected = layers.filter((l) => ids.includes(l.id));
  const item = selected.at(-1),
    fixed = selected.some((l) => l.locked);
  const url = (path: string) => photoUrl(locale, id, path);
  const photo = design.asset ? url(design.asset) : undefined,
    photos = design.gallery?.map(url) ?? [];
  function change(v: Partial<Design>) {
    setReset(false);
    fail("");
    const next = { ...design, ...v };
    if (next.board && !next.board.layers.some((l) => l.kind === "photo" && l.slot === undefined))
      delete next.asset;
    commit({ key, design: next });
  }
  function update(v: Partial<Board>) {
    if (!board) return;
    if ((v.layers?.length ?? 0) > 80) {
      fail(tr("Use up to 80 layers.", "Ugu badnaan 80 lakab."));
      return;
    }
    change({ board: { ...board, ...v } });
  }
  function choose(next?: Template) {
    const selection = next ?? scratch(event.occasion);
    const b = createBoard(selection);
    Object.assign(b, {
      occasion: event.occasion,
      music: board?.music,
      countdown: board?.countdown,
      opening: board?.opening,
      monogram: board?.monogram,
    });
    commit({
      key: selection.key,
      design: {
        ...design,
        font: undefined,
        accent: undefined,
        asset: next ? design.asset : undefined,
        board: next && photo ? withPhoto(b) : b,
      },
    });
    select([]);
    open(0);
    setReset(false);
    fail("");
  }
  function focus(active: string[]) {
    select(active);
    open(active.length ? 3 : 0);
  }
  function insert(kind: Layer["kind"], extra: Partial<Layer> = {}) {
    if (layers.length >= 80) return fail(tr("Use up to 80 layers.", "Ugu badnaan 80 lakab."));
    const id = crypto.randomUUID();
    const l: Layer = {
      kind,
      id,
      x: 195,
      y: 312,
      w: 210,
      h: 210,
      color: "#80334b",
      ...(kind === "text"
        ? ({ x: 58, y: 360, w: 484, h: 120, font: "Fraunces", size: 48, color: "#301827" } as const)
        : {}),
      ...extra,
    };
    update({ layers: [...layers, l] });
    focus([id]);
  }
  function apply(fn: (l: Layer) => Layer) {
    update({ layers: layers.map((l) => (ids.includes(l.id) ? fn(l) : l)) });
  }
  function patch(v: Partial<Layer>) {
    if (!fixed && selected.length === 1) apply((l) => ({ ...l, ...v }));
  }
  function duplicate() {
    if (fixed || !selected.length) return;
    const group = crypto.randomUUID();
    const copies = selected.map((l) => ({
      ...l,
      id: crypto.randomUUID(),
      group: l.group ? group : undefined,
      x: l.x + 16,
      y: l.y + 16,
    }));
    if (copies.length + layers.length <= 80) focus(copies.map((l) => l.id));
    update({ layers: [...layers, ...copies] });
  }
  function remove() {
    if (fixed || !selected.length) return;
    update({ layers: layers.filter((l) => !ids.includes(l.id)) });
    focus([]);
  }
  function reorder(by: number) {
    const moved = layers.filter((l) => !ids.includes(l.id));
    moved.splice(Math.max(0, layers.indexOf(selected[0]) + by), 0, ...selected);
    update({ layers: moved });
  }
  function history(redo = false) {
    draft.step(redo);
    select([]);
    setReset(false);
    if (tab === 3) open(2);
  }
  function restyle([, paper, ink, accent]: (typeof palettes)[number]) {
    update({
      paper,
      gradient: undefined,
      layers: layers.map((l) =>
        locked(l, layers)
          ? l
          : {
              ...l,
              color: l.kind === "text" ? ink : l.color === board?.paper ? paper : accent,
              gradient: undefined,
            },
      ),
    });
  }
  function pair([main, body]: (typeof pairs)[number]) {
    update({
      layers: layers.map((l) =>
        l.kind === "text" && !locked(l, layers)
          ? { ...l, font: l.field === "title" ? main : body }
          : l,
      ),
    });
  }
  async function upload(file: File, gallery: boolean) {
    if (
      file.size > 900000 ||
      !board ||
      (!gallery &&
        layers.length >= 80 &&
        !layers.some((l) => l.kind === "photo" && l.slot === undefined))
    )
      return report("failed");
    const form = new FormData();
    form.set("photo", file);
    draft.busy(true);
    try {
      const path = await uploadPhoto(id, form);
      if (!path) report("failed");
      else if (gallery) change({ gallery: [...(design.gallery ?? []), path] });
      else change({ asset: path, board: withPhoto(board) });
    } catch {
      report("failed");
    } finally {
      draft.busy(false);
    }
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        !editable ||
        pending ||
        show ||
        !board ||
        draft.recovery ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable],dialog"))
      )
        return;
      const mod = e.metaKey || e.ctrlKey,
        k = e.key.toLowerCase();
      if (mod && k === "z") history(e.shiftKey);
      else if (mod && k === "y") history(true);
      else if (mod && k === "d" && item) duplicate();
      else if (mod && k === "s") void draft.save(false);
      else if (k === "escape") focus([]);
      else if (item && (k === "backspace" || k === "delete")) remove();
      else if (item && !fixed && k.startsWith("arrow")) {
        const step = e.shiftKey ? 10 : 1;
        apply((l) => ({
          ...l,
          x: clamp(l.x + (k === "arrowright" ? step : k === "arrowleft" ? -step : 0), -2000, 2000),
          y: clamp(l.y + (k === "arrowdown" ? step : k === "arrowup" ? -step : 0), -2000, 2000),
        }));
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const group = item?.group && selected.every((l) => l.group === item.group);
  const shared = { design, lang: locale, change, update, upload };
  const tools = (
    <div className={s.row}>
      {selected.length > 1 && !fixed && (
        <button
          onClick={() => {
            const id = group ? undefined : crypto.randomUUID();
            apply((l) => ({ ...l, group: id }));
          }}
        >
          {group ? tr("Ungroup", "Kala saar") : tr("Group", "Isku dar")}
        </button>
      )}
      <label className={s.check}>
        <input type="checkbox" checked={safe} onChange={() => guide(!safe)} />
        {tr("Safe area", "Xuduud")}
      </label>
      <label className={s.check}>
        <input type="checkbox" checked={magnet} onChange={() => snap(!magnet)} />
        {tr("Snap", "Isku beeg")}
      </label>
    </div>
  );
  return (
    <div className={s.studio}>
      {draft.recovery && (
        <div className={s.row} role="alert">
          {tr("Recover changes from this tab?", "Soo celi wixii aan kaydsamin?")}
          <button
            onClick={() => {
              commit(draft.recovery!);
              draft.clear();
            }}
          >
            {tr("Recover", "Soo celi")}
          </button>
          <button onClick={draft.clear}>{tr("Discard local changes", "Iska dhaaf")}</button>
        </div>
      )}
      <fieldset disabled={pending || !!draft.recovery}>
        <div className={s.bar}>
          <div className={s.row}>
            {editable && (
              <>
                <button
                  aria-label={tr("Undo", "Ka noqo")}
                  disabled={!draft.canUndo}
                  onClick={() => history()}
                >
                  <Undo2 size={18} />
                </button>
                <button
                  aria-label={tr("Redo", "Ku celi")}
                  disabled={!draft.canRedo}
                  onClick={() => history(true)}
                >
                  <Redo2 size={18} />
                </button>
              </>
            )}
            {board && (
              <button
                aria-label={tr("Export PNG", "Soo dejiso PNG")}
                onClick={async () => {
                  try {
                    fail("");
                    await (await import("./export")).png(stage.current!);
                  } catch {
                    fail(
                      tr(
                        "Image unavailable. Wait for photos and try again.",
                        "Sug sawirrada oo mar kale isku day.",
                      ),
                    );
                  }
                }}
              >
                <Download size={17} />
                PNG
              </button>
            )}
          </div>
          {editable && (
            <div className={s.row}>
              <button
                onClick={() => {
                  preview(true);
                  dialog.current?.showModal();
                }}
              >
                <Eye size={17} />
                {tr("Guest preview", "Eeg")}
              </button>
              <button disabled={draft.disabled} onClick={() => draft.save(false)}>
                {tr("Save draft", "Kaydi qabyada")}
              </button>
              <button
                className={s.action}
                disabled={draft.disabled || (!!board && !layers.length)}
                onClick={() => draft.save(true)}
              >
                {tr("Publish invitation", "Daabac casuumaadda")}
              </button>
            </div>
          )}
        </div>
        {editable && draft.disabled && (
          <p role="alert">
            {tr(
              "This design is paused. Choose another to save.",
              "Naqshaddan waa la hakiyay. Dooro mid kale.",
            )}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {status && (
          <div
            className={s.feedback}
            role={status === "failed" || status === "conflict" ? "alert" : "status"}
          >
            {status === "conflict"
              ? tr(
                  "Someone else edited this draft. Reload to compare before recovering your changes.",
                  "Qof kale ayaa wax beddelay. Dib u fur bogga.",
                )
              : status === "failed"
                ? t.failed
                : status === "published"
                  ? tr("Your invitation is published.", "Casuumaadda waa la daabacay.")
                  : status === "saving"
                    ? tr("Saving…", "Waa la kaydinayaa…")
                    : t.updated}
            {status === "published" && (
              <Link href={`/${locale}/events/${id}/guests`}>
                {t.guests} <span aria-hidden>→</span>
              </Link>
            )}
          </div>
        )}
        <div className={s.layout}>
          <section
            className={s.proof}
            aria-label={tr("Invitation preview", "Muuqaalka casuumaadda")}
          >
            <div className={s.tools}>
              <button
                aria-label={tr("Mobile", "Moobil")}
                aria-pressed={!desktop}
                onClick={() => {
                  wide(false);
                  scale(1);
                }}
              >
                <Smartphone size={17} />
              </button>
              <button
                aria-label={tr("Desktop", "Kombiyuutar")}
                aria-pressed={desktop}
                onClick={() => {
                  wide(true);
                  scale(1);
                }}
              >
                <Monitor size={17} />
              </button>
              <button
                aria-label={tr("Zoom out", "Yaree")}
                disabled={zoom <= 0.5}
                onClick={() => scale(zoom - 0.25)}
              >
                <Minus size={16} />
              </button>
              <button onClick={() => scale(1)}>{zoom * 100}%</button>
              <button
                aria-label={tr("Zoom in", "Weynee")}
                disabled={zoom >= 3}
                onClick={() => scale(zoom + 0.25)}
              >
                <Plus size={16} />
              </button>
            </div>
            <div
              className={s.scroll}
              ref={stage}
              role="region"
              tabIndex={0}
              aria-label={tr("Invitation canvas", "Warqadda casuumaadda")}
            >
              <div
                className={s.sheet}
                style={{ width: desktop ? 540 * zoom + "px" : `calc(var(--width) * ${zoom})` }}
              >
                {board ? (
                  <Canvas
                    design={design}
                    event={event}
                    template={template}
                    photo={photo}
                    photos={photos}
                    ids={ids}
                    select={focus}
                    update={(layers) => update({ layers })}
                    safe={safe}
                    magnet={magnet}
                    so={so}
                    disabled={!editable || pending || !!draft.recovery}
                  />
                ) : (
                  <Invitation template={template} design={design} event={event} photo={photo} />
                )}
              </div>
            </div>
          </section>
          {!editable ? (
            <div>
              <h2>{template.name}</h2>
              <p>
                {tr(
                  "This event is closed. The invitation is read-only.",
                  "Munaasabaddan way xiran tahay.",
                )}
              </p>
              <Link href={`/${locale}/events/${id}/report`}>
                {tr("Event report", "Warbixinta")}
              </Link>
            </div>
          ) : !board ? (
            <div className={s.panel}>
              <h2>{template.name}</h2>
              <p>
                {tr(
                  "Keep this original edition or start a layered design with its wording. Published links stay unchanged.",
                  "Hayso naqshaddan ama ku bilow mid cusub oo qoraalkan leh.",
                )}
              </p>
              <button className={s.action} onClick={() => choose(template)}>
                {tr("Edit in studio", "Wax ka beddel")}
              </button>
            </div>
          ) : (
            <div className={s.panel}>
              <div className={s.tabs}>
                {tabs.map(([en, som, Icon], i) => (
                  <button key={en} aria-pressed={tab === i} onClick={() => open(i)}>
                    <Icon size={18} />
                    {tr(en, som)}
                  </button>
                ))}
              </div>
              <div className={s.body} key={tab}>
                {!layers.length && (
                  <>
                    <h3>{tr("Start with your event", "Ku bilow munaasabadda")}</h3>
                    <p>
                      {tr(
                        "Add your details in one step, or use Add for text and artwork.",
                        "Ku dar macluumaadka ama qoraal iyo sawirro.",
                      )}
                    </p>
                    <button
                      onClick={() =>
                        update({
                          layers: createBoard(findTemplate("linen-fold")!).layers.filter(
                            (l) => l.kind === "text" && l.field !== "occasion",
                          ),
                        })
                      }
                    >
                      {tr("Place event details", "Geli faahfaahinta")}
                    </button>
                  </>
                )}
                {tab === 0 && (
                  <Quick
                    {...shared}
                    photo={photo}
                    template={template}
                    event={event}
                    paused={paused}
                    choose={choose}
                    reset={() => {
                      select([]);
                      commit({
                        key: initialTemplate,
                        design: {
                          board: {
                            ...createBoard(findTemplate(initialTemplate)!),
                            occasion: event.occasion,
                          },
                        },
                      });
                      setReset(true);
                    }}
                    undoReset={reset ? () => history() : undefined}
                  />
                )}
                {tab === 1 && <Library so={so} insert={insert} restyle={restyle} pair={pair} />}
                {(tab === 2 || (tab === 3 && !item)) && (
                  <>
                    {tools}
                    <p>
                      {tr(
                        "Check several layers to group them. Drag on the card or use the arrow keys. Shift moves ten steps.",
                        "Dooro lakabyo si aad isugu darto. Jiid ama isticmaal fallaadhaha.",
                      )}
                    </p>
                    {layers
                      .slice()
                      .reverse()
                      .map((l) => (
                        <div className={s.layer} key={l.id}>
                          <input
                            type="checkbox"
                            aria-label={tr("Select ", "Dooro ") + layerName(l, so)}
                            checked={ids.includes(l.id)}
                            onChange={() => {
                              const group = members(l, layers).map((v) => v.id);
                              select(
                                ids.includes(l.id)
                                  ? ids.filter((id) => !group.includes(id))
                                  : [...ids, ...group],
                              );
                            }}
                          />
                          <button
                            aria-pressed={ids.includes(l.id)}
                            onClick={() => focus(members(l, layers).map((v) => v.id))}
                          >
                            {layerName(l, so)} {l.locked ? tr("· Locked", "· Xiran") : ""}
                          </button>
                        </div>
                      ))}
                    <details>
                      <summary>{tr("Shortcuts", "Furayaasha")}</summary>Ctrl / ⌘ + Z ·{" "}
                      {tr("Undo", "Ka noqo")}
                      <br />
                      Ctrl / ⌘ + Shift + Z · {tr("Redo", "Ku celi")}
                      <br />
                      Ctrl / ⌘ + D · {tr("Duplicate", "Nuqul")}
                      <br />
                      Ctrl / ⌘ + S · {tr("Save", "Kaydi")}
                    </details>
                  </>
                )}
                {tab === 3 && item && (
                  <>
                    {tools}
                    {selected.length > 1 && !fixed && (
                      <SelectionSize selected={selected} so={so} apply={apply} />
                    )}
                    <Inspector
                      multiple={selected.length > 1}
                      key={item.id}
                      so={so}
                      board={board}
                      design={design}
                      change={change}
                      l={item}
                      fixed={fixed}
                      duplicate={duplicate}
                      remove={remove}
                      lock={() => apply((l) => ({ ...l, locked: !fixed }))}
                      patch={patch}
                      reorder={reorder}
                    />
                  </>
                )}
                {tab === 4 && <Delivery {...shared} photos={photos} />}
              </div>
            </div>
          )}
        </div>
      </fieldset>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-label={tr("Guest preview", "Eeg")}
        onClose={() => preview(false)}
      >
        <button
          className={s.close}
          aria-label={tr("Close", "Xir")}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {show && (
          <GuestPreview
            lang={locale}
            event={event}
            template={template}
            design={design}
            photo={photo}
            photos={photos}
          />
        )}
      </dialog>
    </div>
  );
}
