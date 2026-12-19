import { z } from "zod";

export const fonts = ["Cormorant", "Fraunces", "Caveat", "DM Sans"] as const;
export const assets = {
  swans: ["Illustrations", "Swans", "Shimbiro"],
  case: ["Illustrations", "Ring box", "Sanduuqa faraantiga"],
  candles: ["Illustrations", "Candles", "Shumacyo"],
  book: ["Illustrations", "Open book", "Buug furan"],
  cloche: ["Illustrations", "Serving dish", "Saxan daboolan"],
  tower: ["Illustrations", "Tower", "Daar"],
  podium: ["Illustrations", "Lectern", "Miiska khudbadda"],
  windmill: ["Illustrations", "Pinwheel", "Marawaxad"],
  doves: ["Illustrations", "Doves", "Qoolley"],
  rings: ["Ornaments", "Wedding rings", "Faraantiyo"],
  lily: ["Flowers", "Calla lily", "Ubax"],
  jewel: ["Illustrations", "Diamond ring", "Faraanti"],
  letter: ["Illustrations", "Love letter", "Warqad jacayl"],
  jasmine: ["Flowers", "Jasmine", "Yaasmiin"],
  balloons: ["Illustrations", "Balloons", "Buufinno"],
  parcel: ["Illustrations", "Wrapped gift", "Hadiyad"],
  cap: ["Illustrations", "Graduation cap", "Koofiyadda qalin-jabinta"],
  diploma: ["Illustrations", "Diploma", "Shahaado"],
  wreath: ["Botanical", "Laurel wreath", "Ubax wareegsan"],
  tea: ["Illustrations", "Teapot", "Kildhi shaah"],
  pear: ["Illustrations", "Pear", "Furuut"],
  city: ["Illustrations", "Skyline", "Magaalo"],
  bridge: ["Illustrations", "Bridge", "Buundo"],
  facets: ["Shapes", "Crystal", "Kiristaal"],
  hall: ["Illustrations", "Auditorium", "Hool"],
  mic: ["Illustrations", "Microphone", "Makarafoon"],
  broadcast: ["Shapes", "Sound waves", "Hirarka codka"],
  lantern: ["Illustrations", "Lantern", "Faynuus"],
  kite: ["Illustrations", "Kite", "Shimbir waraaq ah"],
  sprout: ["Botanical", "Wild stems", "Laamo"],
  fan: ["Ornaments", "Deco fan", "Marawaxad"],
  floret: ["Flowers", "Paper flower", "Ubax waraaq ah"],
  scallop: ["Shapes", "Scallop", "Goobo is xiga"],
  flash: ["Shapes", "Burst", "Iftiin"],
  beams: ["Patterns", "Sun rays", "Fallaaraha qorraxda"],
  orbit: ["Shapes", "Orbit", "Wareeg"],
  braid: ["Patterns", "Basket weave", "Tidcan"],
  archway: ["Illustrations", "Carved doorway", "Albaab"],
  hill: ["Illustrations", "Dunes", "Ciid"],
  lace: ["Patterns", "Lace edge", "Xarig qurxin"],
  loops: ["Ornaments", "Ribbon loops", "Xarig wareegsan"],
  iris: ["Flowers", "Iris", "Ubax"],
  poppy: ["Flowers", "Poppy", "Ubax cas"],
  palm: ["Botanical", "Palm frond", "Caleen timireed"],
  olive: ["Botanical", "Olive branch", "Saytuun"],
  bow: ["Ornaments", "Silk bow", "Xarig"],
  filigree: ["Ornaments", "Gilt flourish", "Qurxin"],
  moon: ["Illustrations", "Crescent", "Dayax"],
  dhow: ["Illustrations", "Sailing dhow", "Doon"],
  cake: ["Illustrations", "Birthday cake", "Keeg"],
  plate: ["Illustrations", "Supper plate", "Saxan"],
  cherry: ["Stickers", "Cherries", "Miro"],
  star: ["Stickers", "Sparkle", "Xiddig"],
  sun: ["Stickers", "Sunburst", "Qorrax"],
  heart: ["Stickers", "Heart", "Wadne"],
  cloth: ["Patterns", "Woven band", "Maro"],
  check: ["Patterns", "Gingham", "Shax"],
  wash: ["Textures", "Watercolor wash", "Rinji"],
  grain: ["Textures", "Paper grain", "Warqad"],
  wave: ["Shapes", "Wave", "Mowjad"],
  box: ["Shapes", "Rectangle", "Laydi"],
  oval: ["Shapes", "Ellipse", "Goobo"],
  arch: ["Shapes", "Arch", "Qaanso"],
  rule: ["Shapes", "Line", "Xariiq"],
} as const;
export type Asset = keyof typeof assets;
const color = z.string().regex(/^#[a-f\d]{6}$/i);
const unit = z.number().min(0).max(1);
const angle = z.number().min(-360).max(360);
const point = z.number().min(-2400).max(2400);
const length = z.number().min(1).max(2400);
const id = z.string().regex(/^[\w-]{1,40}$/);
export const fields = ["title", "message", "date", "venue", "occasion", "time", "guest"] as const;
export const masks = ["square", "round", "oval", "arch", "heart"] as const;
const layer = z.strictObject({
  id,
  kind: z.enum(["text", "art", "photo"]),
  x: point,
  y: point,
  w: length,
  h: length,
  color,
  gradient: color.optional(),
  angle: angle.optional(),
  rotation: angle.optional(),
  opacity: unit.optional(),
  locked: z.boolean().optional(),
  group: id.optional(),
  border: color.optional(),
  stroke: z.number().min(0).max(40).optional(),
  shadow: color.optional(),
  blur: z.number().min(0).max(24).optional(),
  offset: z.number().min(-40).max(40).optional(),
  art: z.enum(Object.keys(assets) as Asset[]).optional(),
  field: z.enum(fields).optional(),
  text: z.string().max(500).optional(),
  font: z.enum(fonts).optional(),
  size: z.number().min(4).max(400).optional(),
  weight: z.number().min(400).max(700).optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  caps: z.boolean().optional(),
  tracking: z.number().min(-5).max(25).optional(),
  leading: z.number().min(0.7).max(2).optional(),
  align: z.enum(["start", "middle", "end"]).optional(),
  mask: z.enum(masks).optional(),
  slot: z.number().int().min(0).max(5).optional(),
  cropX: unit.optional(),
  cropY: unit.optional(),
  zoom: z.number().min(1).max(5).optional(),
  motion: z.enum(["still", "float", "swing", "appear"]).optional(),
});
export const boardSchema = z.strictObject({
  version: z.literal(2),
  occasion: z
    .enum([
      "wedding",
      "engagement",
      "birthday",
      "conference",
      "corporate",
      "dinner",
      "graduation",
      "other",
    ])
    .optional(),
  paper: color,
  gradient: color.optional(),
  angle: angle.optional(),
  layers: z
    .array(layer)
    .max(80)
    .refine((ls) => new Set(ls.map((l) => l.id)).size === ls.length),
  envelope: color.optional(),
  seal: color.optional(),
  monogram: z.string().max(5).optional(),
  opening: z.enum(["lift", "unfold", "fade", "none"]).optional(),
  countdown: z.boolean().optional(),
  music: z.enum(["off", "tide", "bloom"]).optional(),
});
const path = z.string().regex(/^[\da-f-]{36}\/[\da-f-]{36}\.webp$/);
export const settings = z.strictObject({
  headline: z.string().max(150).optional(),
  message: z.string().max(360).optional(),
  accent: color.optional(),
  font: z.enum(["classic", "editorial", "sans"]).optional(),
  showVenue: z.boolean().optional(),
  asset: path.optional(),
  gallery: z.array(path).max(6).optional(),
  board: boardSchema.optional(),
});
export type Board = z.infer<typeof boardSchema>;
export type Layer = z.infer<typeof layer>;
export type Design = z.infer<typeof settings>;
export type Snapshot = { key: string; design: Design };
export const W = 600,
  H = 840;
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function photoUrl(locale: string, id: string, path: string) {
  return (
    "/" + locale + "/events/" + id + "/design/photo/" + encodeURIComponent(path.split("/").pop()!)
  );
}
