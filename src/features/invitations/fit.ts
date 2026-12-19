import type { Layer } from "./document";
export const face = (l: Layer) => "Print" + (l.font ?? "DM Sans").replace(" ", "");
export function fit(l: Layer, content: string, ctx?: CanvasRenderingContext2D | null) {
  const text = l.caps ? content.toUpperCase() : content;
  const tracking = l.tracking ?? 0;
  const leading = l.leading ?? 1.12;
  if (ctx) ctx.font = (l.italic ? "italic " : "") + (l.weight ?? 500) + " 100px " + face(l);
  const widths = new Map<string, number>();
  function width(s: string) {
    if (!widths.has(s))
      widths.set(s, ctx ? ctx.measureText(s).width / 100 : Array.from(s).length * 0.56);
    return widths.get(s)!;
  }
  function layout(size: number) {
    const lines: string[] = [];
    const space = width(" ") * size + tracking;
    const limit = l.w * (l.italic ? 0.94 : 0.985);
    for (const paragraph of text.split("\n")) {
      let line = "",
        used = 0;
      for (const word of paragraph.trim().split(/\s+/)) {
        const w = width(word) * size + tracking * Array.from(word).length;
        if (line && used + w + space > limit) {
          lines.push(line);
          line = "";
          used = 0;
        }
        if (w > limit) {
          for (const ch of Array.from(word)) {
            const advance = width(ch) * size + tracking;
            if (line && used + advance > limit) {
              lines.push(line);
              line = "";
              used = 0;
            }
            line += ch;
            used += advance;
          }
        } else {
          used += w + (line ? space : 0);
          line += (line ? " " : "") + word;
        }
      }
      lines.push(line);
    }
    return { lines, size, step: size * leading };
  }
  let high = l.size ?? 32,
    low = 0.1;
  let result = layout(high);
  // Keep short names together if a modest reduction avoids a stranded ampersand.
  if (l.field === "title" && result.lines.length === 2 && !text.includes("\n")) {
    const single =
      (l.w * (l.italic ? 0.94 : 0.985) - tracking * Array.from(text).length) / width(text);
    if (single >= high * 0.72 && single * leading <= l.h) {
      const candidate = layout(Math.min(high, single * 0.99));
      if (candidate.lines.length === 1) return candidate;
    }
  }
  if (result.lines.length * result.step <= l.h) return result;
  for (let i = 0; i < 11; i++) {
    const mid = (low + high) / 2;
    result = layout(mid);
    if (result.lines.length * result.step > l.h) high = mid;
    else low = mid;
  }
  return layout(low);
}
