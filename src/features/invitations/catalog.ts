import { boardSchema, type Design } from "./document";
export type { Design } from "./document";
import type { Database, Json } from "@/lib/supabase/database.types";
export type Occasion = Database["public"]["Enums"]["occasion"];
export type Template = {
  key: string;
  name: string;
  occasion: Occasion;
  paper: string;
  ink: string;
  layout: "arch" | "column" | "poster" | "side" | "ticket" | "frame";
  motif: string;
};
export const templates: Template[] = [
  {
    key: "garden-letter",
    name: "Garden Letter",
    occasion: "wedding",
    paper: "#f6eedb",
    ink: "#702638",
    layout: "arch",
    motif: "vine",
  },
  {
    key: "silk-knot",
    name: "Silk Knot",
    occasion: "engagement",
    paper: "#f5ddd5",
    ink: "#643431",
    layout: "frame",
    motif: "knot",
  },
  {
    key: "tidal-vows",
    name: "Tidal Vows",
    occasion: "wedding",
    paper: "#e7efef",
    ink: "#204658",
    layout: "side",
    motif: "tide",
  },
  {
    key: "night-garden",
    name: "Night Garden",
    occasion: "wedding",
    paper: "#213a32",
    ink: "#f2dfae",
    layout: "column",
    motif: "palm",
  },
  {
    key: "ribbon-day",
    name: "Ribbon Day",
    occasion: "birthday",
    paper: "#ffd9b3",
    ink: "#783a27",
    layout: "poster",
    motif: "ribbon",
  },
  {
    key: "candle-song",
    name: "Candle Song",
    occasion: "birthday",
    paper: "#faf1d0",
    ink: "#713c46",
    layout: "column",
    motif: "candles",
  },
  {
    key: "confetti-cut",
    name: "Confetti Cut",
    occasion: "birthday",
    paper: "#efcbd2",
    ink: "#472739",
    layout: "ticket",
    motif: "confetti",
  },
  {
    key: "laurel-press",
    name: "Laurel Press",
    occasion: "graduation",
    paper: "#e9e5cf",
    ink: "#314735",
    layout: "frame",
    motif: "laurel",
  },
  {
    key: "open-chapter",
    name: "Open Chapter",
    occasion: "graduation",
    paper: "#e6eaf3",
    ink: "#243b63",
    layout: "side",
    motif: "pages",
  },
  {
    key: "the-commencement",
    name: "Commencement",
    occasion: "graduation",
    paper: "#2a3044",
    ink: "#f2e7c9",
    layout: "poster",
    motif: "steps",
  },
  {
    key: "olive-table",
    name: "Olive Table",
    occasion: "dinner",
    paper: "#e2e3c9",
    ink: "#3f4b2e",
    layout: "column",
    motif: "olive",
  },
  {
    key: "supper-club",
    name: "Supper Club",
    occasion: "dinner",
    paper: "#773831",
    ink: "#fcdfba",
    layout: "ticket",
    motif: "plate",
  },
  {
    key: "linen-fold",
    name: "Linen Fold",
    occasion: "dinner",
    paper: "#efe4d9",
    ink: "#64483c",
    layout: "side",
    motif: "linen",
  },
  {
    key: "assembly",
    name: "Assembly",
    occasion: "conference",
    paper: "#ecede6",
    ink: "#293d36",
    layout: "poster",
    motif: "assembly",
  },
  {
    key: "the-forum",
    name: "The Forum",
    occasion: "conference",
    paper: "#d6e5e5",
    ink: "#213a4c",
    layout: "arch",
    motif: "forum",
  },
  {
    key: "formal-note",
    name: "Formal Note",
    occasion: "corporate",
    paper: "#eeebe1",
    ink: "#373a40",
    layout: "frame",
    motif: "seal",
  },
  {
    key: "exchange",
    name: "Exchange",
    occasion: "corporate",
    paper: "#222f3a",
    ink: "#dee6d5",
    layout: "side",
    motif: "exchange",
  },
  {
    key: "moonrise",
    name: "Moonrise",
    occasion: "engagement",
    paper: "#302c42",
    ink: "#f4dbc1",
    layout: "arch",
    motif: "moon",
  },
  {
    key: "coastal-post",
    name: "Coastal Post",
    occasion: "other",
    paper: "#e4ebda",
    ink: "#355b58",
    layout: "ticket",
    motif: "stamp",
  },
  {
    key: "gathered-thread",
    name: "Gathered Thread",
    occasion: "other",
    paper: "#f1e3c4",
    ink: "#623c2e",
    layout: "frame",
    motif: "weave",
  },
];
export const findTemplate = (key: string) => templates.find((t) => t.key === key);

export function readDesign(value: Json): Design {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return {
    board: boardSchema.safeParse(value.board).data,
    gallery: Array.isArray(value.gallery)
      ? value.gallery.filter((p): p is string => typeof p === "string").slice(0, 6)
      : undefined,
    headline: typeof value.headline === "string" ? value.headline : undefined,
    message: typeof value.message === "string" ? value.message : undefined,
    accent:
      typeof value.accent === "string" && /^#[\da-f]{6}$/i.test(value.accent)
        ? value.accent
        : undefined,
    font:
      value.font === "sans" || value.font === "classic" || value.font === "editorial"
        ? value.font
        : undefined,
    showVenue: value.showVenue !== false,
    asset: typeof value.asset === "string" ? value.asset : undefined,
  };
}
