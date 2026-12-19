import { useState, useRef, type PointerEvent } from "react";
import { RotateCw, MoveDiagonal2 } from "lucide-react";
import { Invitation, type InvitationEvent } from "./invitation";
import type { Design, Template } from "./catalog";
import { W, H, type Layer, clamp } from "./document";
import { bounds, snap, transform, members, locked, type Rect, type Guide } from "./geometry";
import s from "./studio.module.css";
const position = ({ x, y, w, h }: Rect) => ({
  left: (x / W) * 100 + "%",
  top: (y / H) * 100 + "%",
  width: (w / W) * 100 + "%",
  height: (h / H) * 100 + "%",
});
type Drag = {
  x: number;
  y: number;
  mode: string;
  box: Rect;
  ids: string[];
  next?: Layer[];
  pointer: number;
};
export function Canvas({
  design,
  event,
  photo,
  photos,
  template,
  ids,
  select,
  update,
  safe,
  magnet,
  so,
  disabled,
}: {
  design: Design;
  event: InvitationEvent;
  photo?: string;
  photos?: string[];
  template: Template;
  ids: string[];
  select: (ids: string[]) => void;
  update: (layers: Layer[]) => void;
  safe: boolean;
  magnet: boolean;
  so: boolean;
  disabled: boolean;
}) {
  const board = design.board!;
  const root = useRef<HTMLDivElement>(null),
    drag = useRef<Drag | null>(null);
  const [temp, preview] = useState<Layer[]>(),
    [guides, show] = useState<Guide[]>([]);
  const layers = temp ?? board.layers;
  const selected = layers.filter((l) => ids.includes(l.id));
  const box = selected.length ? bounds(selected) : null;
  function point(e: PointerEvent) {
    const r = root.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  }
  function start(e: PointerEvent, mode: string, l?: Layer) {
    if (disabled || !e.isPrimary || e.button !== 0) return;
    e.stopPropagation();
    let active = ids;
    if (l) {
      const group = members(l, layers).map((v) => v.id);
      if (e.shiftKey) {
        select(ids.includes(l.id) ? ids.filter((id) => !group.includes(id)) : [...ids, ...group]);
        return;
      }
      if (!ids.includes(l.id)) active = group;
      select(active);
    }
    const items = layers.filter((l) => active.includes(l.id));
    if (!items.length || items.some((l) => l.locked)) return;
    root.current!.setPointerCapture(e.pointerId);
    drag.current = { ...point(e), mode, ids: active, box: bounds(items), pointer: e.pointerId };
  }
  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    const p = point(e),
      b = d.box,
      cx = b.x + b.w / 2,
      cy = b.y + b.h / 2;
    let dx = p.x - d.x,
      dy = p.y - d.y;
    if (!d.next && Math.hypot(dx, dy) < 3) return;
    let angle = ((Math.atan2(p.y - cy, p.x - cx) - Math.atan2(d.y - cy, d.x - cx)) * 180) / Math.PI;
    if (e.shiftKey) angle = Math.round(angle / 15) * 15;
    if (d.mode === "move") {
      if (magnet && !e.altKey) {
        const match = snap(
          { ...b, x: b.x + dx, y: b.y + dy },
          board.layers.filter((l) => !d.ids.includes(l.id)),
          6,
        );
        dx += match.dx;
        dy += match.dy;
        show(match.guides);
      }
      dx = clamp(dx, 10 - b.w - b.x, W - b.x - 10);
      dy = clamp(dy, 10 - b.h - b.y, H - b.y - 10);
    }
    if (d.mode === "resize" && e.shiftKey) dy = (dx * b.h) / b.w;
    d.next = board.layers.map((l) => {
      if (!d.ids.includes(l.id)) return l;
      const moved = transform(l, b, d.mode, dx, dy, angle);
      return { ...moved, x: clamp(moved.x, -2400, 2400), y: clamp(moved.y, -2400, 2400) };
    });
    preview(d.next);
  }
  function finish(cancel: boolean) {
    const next = drag.current?.next;
    drag.current = null;
    preview(undefined);
    show([]);
    if (next && !cancel) update(next);
  }
  return (
    <div
      className={s.canvas}
      ref={root}
      onPointerDown={() => select([])}
      onPointerMove={move}
      onPointerUp={() => finish(false)}
      onPointerCancel={() => finish(true)}
      onLostPointerCapture={() => finish(true)}
    >
      <Invitation
        design={{ ...design, board: { ...board, layers } }}
        event={event}
        template={template}
        photo={photo}
        photos={photos}
      />
      {!disabled && (
        <div className={s.overlay}>
          {layers.map((l) =>
            locked(l, layers) ? null : (
              <div
                key={l.id}
                data-hit={l.id}
                style={{ ...position(l), transform: `rotate(${l.rotation ?? 0}deg)` }}
                className={s.hit}
                onPointerDown={(e) => start(e, "move", l)}
              />
            ),
          )}
          {safe && <div className={s.safe} style={position({ x: 30, y: 30, w: 540, h: 780 })} />}
          {guides.map((g, i) => (
            <div
              key={i}
              className={s.guide}
              style={position({
                x: g.axis === "x" ? g.at : 0,
                y: g.axis === "y" ? g.at : 0,
                w: g.axis === "x" ? (g.gap ?? 1.8) : W,
                h: g.axis === "y" ? (g.gap ?? 1.8) : H,
              })}
            >
              {g.gap ? Math.round(g.gap) : null}
            </div>
          ))}
          {box && (
            <div className={s.selection} style={position(box)}>
              {!selected.some((l) => l.locked) && (
                <>
                  <span title={so ? "Wareeji" : "Rotate"} onPointerDown={(e) => start(e, "rotate")}>
                    <RotateCw size={16} />
                  </span>
                  <span title={so ? "Cabbir" : "Resize"} onPointerDown={(e) => start(e, "resize")}>
                    <MoveDiagonal2 size={16} />
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
