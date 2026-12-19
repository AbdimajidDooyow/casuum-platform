import { clamp, type Layer, W, H } from "./document";
export type Rect = Pick<Layer, "x" | "y" | "w" | "h">;
export function bounds(items: Layer[]): Rect {
  const x = Math.min(...items.map((l) => l.x)),
    y = Math.min(...items.map((l) => l.y));
  return {
    x,
    y,
    w: Math.max(...items.map((l) => l.x + l.w)) - x,
    h: Math.max(...items.map((l) => l.y + l.h)) - y,
  };
}
export function members(l: Layer, layers: Layer[]) {
  return l.group ? layers.filter((v) => v.group === l.group) : [l];
}
export function locked(l: Layer, layers: Layer[]) {
  return members(l, layers).some((v) => v.locked);
}
export type Guide = { axis: "x" | "y"; at: number; gap?: number };
export function snap(box: Rect, others: Layer[], distance: number) {
  const guides: Guide[] = [];
  const adjust = (axis: "x" | "y", size: "w" | "h", extent: number) => {
    const start = box[axis],
      width = box[size];
    const points = [
      0,
      30,
      extent / 2,
      extent - 30,
      extent,
      ...others.flatMap((l) => [l[axis], l[axis] + l[size] / 2, l[axis] + l[size]]),
    ];
    let delta = distance,
      match: Guide | undefined;
    for (const point of points)
      for (const edge of [start, start + width / 2, start + width]) {
        if (Math.abs(point - edge) < Math.abs(delta)) {
          delta = point - edge;
          match = { axis, at: point };
        }
      }
    const before = Math.max(...others.map((l) => l[axis] + l[size]).filter((v) => v <= start));
    const after = Math.min(...others.map((l) => l[axis]).filter((v) => v >= start + width));
    const gap = (after - before - width) / 2;
    if (Number.isFinite(gap) && Math.abs(before + gap - start) < Math.abs(delta)) {
      guides.push({ axis, at: before, gap }, { axis, at: after - gap, gap });
      return before + gap - start;
    }
    if (match) {
      guides.push(match);
      return delta;
    }
    return 0;
  };
  return { dx: adjust("x", "w", W), dy: adjust("y", "h", H), guides };
}
export function transform(
  l: Layer,
  box: Rect,
  mode: string,
  dx: number,
  dy: number,
  angle: number,
): Layer {
  const cx = box.x + box.w / 2,
    cy = box.y + box.h / 2;
  if (mode === "rotate") {
    const a = (angle * Math.PI) / 180,
      x = l.x + l.w / 2 - cx,
      y = l.y + l.h / 2 - cy;
    return {
      ...l,
      rotation: Math.round(((l.rotation ?? 0) + angle) % 360),
      x: cx + x * Math.cos(a) - y * Math.sin(a) - l.w / 2,
      y: cy + y * Math.cos(a) + x * Math.sin(a) - l.h / 2,
    };
  }
  if (mode === "resize") {
    const sx = clamp((box.w + dx) / box.w, 8 / box.w, 2000 / box.w),
      sy = clamp((box.h + dy) / box.h, 8 / box.h, 2000 / box.h);
    return {
      ...l,
      x: box.x + (l.x - box.x) * sx,
      y: box.y + (l.y - box.y) * sy,
      w: Math.max(1, l.w * sx),
      h: Math.max(1, l.h * sy),
      size: l.kind === "text" ? clamp((l.size ?? 32) * Math.min(sx, sy), 4, 400) : undefined,
    };
  }
  return { ...l, x: l.x + dx, y: l.y + dy };
}
export function contrast(a: string, b: string) {
  const luminance = (hex: string) =>
    [1, 3, 5].reduce((sum, pos, i) => {
      const v = parseInt(hex.slice(pos, pos + 2), 16) / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      );
    }, 0.05);
  return Math.max(luminance(a), luminance(b)) / Math.min(luminance(a), luminance(b));
}
