import { templates as originals } from "./originals";
import { families, styleNames, type Family, type Style } from "./families";
import { copy } from "@/i18n/locale";

import { boardSchema, type Design } from "./document";
export type { Design } from "./document";
import type { Database, Json } from "@/lib/supabase/database.types";
export type Occasion = Database["public"]["Enums"]["occasion"];
export type Template = {
  family?: Family;
  style: Style;
  key: string;
  name: string;
  occasion: Occasion;
  paper: string;
  ink: string;
  layout?: "arch" | "column" | "poster" | "side" | "ticket" | "frame";
  motif?: string;
};
export const occasions = Object.keys(copy.en.kinds) as Occasion[];
const familyKeys = Object.keys(families) as Family[];
function editions(occasion: Occasion): Template[] {
  return familyKeys.map((family) => {
    const [style, name, paper, ink] = families[family];
    return { key: occasion + "-" + family, family, style, occasion, name, paper, ink };
  });
}

export const templates = [...originals, ...occasions.flatMap(editions)];
const index = new Map(templates.map((t) => [t.key, t]));

// Scratch is independent of any paused design and never appears in the style results.
export function scratch(occasion: Occasion): Template {
  return {
    key: "blank-" + occasion,
    name: "Studio",
    occasion,
    paper: "#fffcf4",
    ink: "#241c32",
    style: "Minimalist",
  };
}
for (const occasion of occasions) {
  const blank = scratch(occasion);
  index.set(blank.key, blank);
}

export const findTemplate = (key: string) => index.get(key);
const library = new Map<Occasion, Map<Style, Template[]>>();
for (const occasion of occasions) {
  const selections = templates.filter((t) => t.occasion === occasion);
  library.set(
    occasion,
    new Map(styleNames.map((style) => [style, selections.filter((t) => t.style === style)])),
  );
}
export function collections(occasion: Occasion, paused: readonly string[] = []) {
  const hidden = new Set(paused);
  return Array.from(library.get(occasion)!, ([style, items]) => ({
    style,
    items: items.filter((t) => !hidden.has(t.key)),
  })).filter((g) => g.items.length);
}
export function defaultTemplate(occasion: Occasion, paused: readonly string[] = []) {
  return (
    originals.find((t) => t.occasion === occasion && !paused.includes(t.key)) ??
    collections(occasion, paused)[0]?.items[0] ??
    scratch(occasion)
  );
}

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
