import type { Template, Design } from "./catalog";
import type { Board, Layer } from "./document";
import { createOriginalBoard } from "./originals";
import { atelier, type Layout } from "./atelier";
import type { Family } from "./families";
import { painted } from "./painted";
import { press } from "./press";
import { forms } from "./forms";

const layouts = { ...painted, ...press, ...forms } satisfies Record<Family, Layout>;

export function createBoard(t: Template, d: Design = {}): Board {
  if (t.key.startsWith("blank-"))
    return { version: 2, paper: t.paper, occasion: t.occasion, layers: [] };
  if (!t.family) return { ...createOriginalBoard(t, d), occasion: t.occasion };
  const tools = atelier(t);
  layouts[t.family](tools);
  return tools.board;
}

export const palettes = [
  ["Orchard", "#fff4de", "#472033", "#c8263d"],
  ["Lagoon", "#d7f1ed", "#063638", "#1c8279"],
  ["Ink", "#191932", "#fff1cd", "#ff875e"],
  ["Petal", "#f7cee0", "#521740", "#a72560"],
  ["Citrus", "#fcef91", "#203d20", "#ed562f"],
  ["Clay", "#7b271c", "#fff1d8", "#ffbf69"],
] as const;
export const pairs = [
  ["Cormorant", "DM Sans"],
  ["Caveat", "Fraunces"],
  ["Fraunces", "Cormorant"],
  ["DM Sans", "Caveat"],
] as const;
export function withPhoto(board: Board): Board {
  if (board.layers.some((l) => l.kind === "photo" && l.slot === undefined)) return board;
  // Keep an uploaded cover clear of bound text when moving between layouts.
  const bounds = board.layers
    .filter((l) => l.kind === "text")
    .map((l) => {
      const angle = ((l.rotation ?? 0) * Math.PI) / 180;
      const cos = Math.abs(Math.cos(angle)),
        sin = Math.abs(Math.sin(angle));
      const halfWidth = (l.w * cos + l.h * sin) / 2 + 6,
        halfHeight = (l.h * cos + l.w * sin) / 2 + 6;
      return { cx: l.x + l.w / 2, cy: l.y + l.h / 2, halfWidth, halfHeight };
    });
  function placement() {
    for (const size of [216, 172, 132, 100, 76, 52]) {
      for (let y = 24; y + size <= 816; y += 12) {
        for (const cx of [300, 450, 150, 510, 90, 548, 52]) {
          if (cx - size / 2 < 20 || cx + size / 2 > 580) continue;
          if (
            bounds.every(
              (b) =>
                Math.abs(cx - b.cx) >= size / 2 + b.halfWidth ||
                Math.abs(y + size / 2 - b.cy) >= size / 2 + b.halfHeight,
            )
          )
            return { x: cx - size / 2, y, w: size, h: size };
        }
      }
    }
    return { x: 258, y: 24, w: 84, h: 84 };
  }
  const photo: Layer = {
    kind: "photo",
    id: board.layers.some((l) => l.id === "cover") ? crypto.randomUUID() : "cover",
    ...placement(),
    color: board.paper,
    mask: "oval",
    border: board.paper,
    stroke: 5,
  };
  return {
    ...board,
    layers: [...board.layers, photo],
  };
}
