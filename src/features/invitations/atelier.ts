import type { Template, Occasion } from "./catalog";
import type { Layer, Board, Asset } from "./document";

// A scene, a small impression, a repeating motif and a silhouette for each kind of gathering.
const subjects = {
  wedding: ["doves", "rings", "lily", "swans"],
  engagement: ["jewel", "letter", "jasmine", "case"],
  birthday: ["cake", "balloons", "parcel", "candles"],
  graduation: ["cap", "diploma", "wreath", "book"],
  dinner: ["tea", "plate", "pear", "cloche"],
  corporate: ["city", "bridge", "facets", "tower"],
  conference: ["mic", "hall", "broadcast", "podium"],
  other: ["lantern", "kite", "dhow", "windmill"],
} as const satisfies Record<Occasion, readonly [Asset, Asset, Asset, Asset]>;

export function atelier({ paper, ink, occasion }: Template) {
  const [scene, mark, motif, silhouette] = subjects[occasion];
  const business = occasion === "corporate" || occasion === "conference";
  const pair = occasion === "wedding" || occasion === "engagement";
  const party = occasion === "birthday";
  const board: Board = { version: 2, paper, occasion, layers: [], envelope: ink, seal: paper };
  const add = (layer: Omit<Layer, "id">) =>
    board.layers.push({ ...layer, id: "l" + board.layers.length });
  const art = (
    art: Asset,
    x: number,
    y: number,
    w: number,
    h: number,
    color = ink,
    rotation = 0,
    opacity = 1,
  ) => add({ kind: "art", art, x, y, w, h, color, rotation, opacity });
  const box = (x: number, y: number, w: number, h: number, color = ink) =>
    art("box", x, y, w, h, color);
  const square = (
    artwork: Asset,
    cx: number,
    cy: number,
    size: number,
    color = ink,
    rotation = 0,
    opacity = 1,
  ) => art(artwork, cx - size / 2, cy - size / 2, size, size, color, rotation, opacity);
  const frame = (inset: number, weight = 2, color = ink) => {
    box(inset, inset, 600 - inset * 2, weight, color);
    box(inset, 840 - inset - weight, 600 - inset * 2, weight, color);
    box(inset, inset, weight, 840 - inset * 2, color);
    box(600 - inset - weight, inset, weight, 840 - inset * 2, color);
  };
  const photo = (
    x: number,
    y: number,
    w: number,
    h: number,
    mask: Layer["mask"],
    color: string,
    rotation = 0,
    art: Asset = scene,
  ) => add({ kind: "photo", x, y, w, h, mask, color, rotation, art });
  const text = (
    field: Layer["field"],
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    extra: Partial<Layer> = {},
  ) =>
    add({
      kind: "text",
      x,
      y,
      w,
      h,
      color: ink,
      font: "DM Sans",
      weight: 500,
      size,
      field,
      ...extra,
    });
  const label = (
    y: number,
    x = 50,
    w = 500,
    align: Layer["align"] = "middle",
    color = ink,
    extra: Partial<Layer> = {},
  ) =>
    text("occasion", x, y, w, 37, business ? 20 : 22, {
      tracking: business ? 3 : 4,
      caps: true,
      align,
      color,
      weight: 700,
      ...extra,
    });
  const title = (
    y: number,
    h: number,
    font: Layer["font"],
    size: number,
    extra: Partial<Layer> = {},
  ) =>
    text("title", 48, y, 504, h, size, {
      font,
      weight: pair ? 500 : business || party ? 700 : 600,
      leading: 1,
      ...extra,
    });
  // Programs emphasize the start time. A supper is typeset like a menu,
  // a ceremony like a formal program. Keep the same editable event bindings.
  const details = (
    y: number,
    x = 50,
    w = 500,
    align: Layer["align"] = "middle",
    font: Layer["font"] = "DM Sans",
    color = ink,
  ) => {
    const body = { align, color, font };
    const message = {
      color,
      align,
      font: business ? "DM Sans" : party ? "Caveat" : "Cormorant",
      italic: !business && !party,
    } as const;
    const date = { ...body, weight: 700 };
    const time = { ...body, tracking: 1 };
    const venue = { ...body, font: "DM Sans" } as const;
    if (occasion === "corporate") {
      text("message", x, y, w, 72, 23, message);
      box(x, y + 80, w, 2, color);
      text("date", x, y + 88, w * 0.65, 47, 31, { ...date, align: "start" });
      text("time", x + w * 0.68, y + 88, w * 0.32, 47, 25, { ...time, align: "end" });
      text("venue", x, y + 139, w, 52, 24, venue);
    } else if (occasion === "conference") {
      text("date", x, y, w * 0.65, 58, 31, { ...date, align: "start" });
      text("time", x + w * 0.68, y, w * 0.32, 58, 25, { ...time, align: "end" });
      box(x, y + 62, w, 2, color);
      text("venue", x, y + 70, w, 50, 24, { ...venue, align: "start" });
      text("message", x, y + 127, w, 72, 23, { ...message, align: "start" });
    } else if (occasion === "dinner") {
      text("message", x, y, w, 65, 30, message);
      text("time", x, y + 71, w, 37, 26, { ...time, tracking: 3 });
      text("date", x, y + 108, w, 44, 32, date);
      text("venue", x, y + 155, w, 44, 22, venue);
    } else if (occasion === "engagement") {
      text("message", x, y, w, 78, 32, message);
      text("date", x, y + 86, w * 0.68, 49, 30, { ...date, align: "start" });
      text("time", x + w * 0.72, y + 86, w * 0.28, 49, 24, { ...time, align: "end" });
      square("star", x + w * 0.7, y + 110, 12, color);
      text("venue", x, y + 148, w, 46, 24, venue);
    } else if (occasion === "graduation") {
      text("message", x, y, w, 69, 29, message);
      box(x + w * 0.26, y + 76, w * 0.48, 1.5, color);
      text("date", x, y + 84, w, 41, 34, { ...date, caps: true, tracking: 1 });
      text("time", x, y + 126, w, 32, 23, time);
      text("venue", x, y + 158, w, 42, 23, venue);
    } else if (party) {
      text("message", x, y, w, 81, 39, message);
      text("date", x, y + 85, w, 44, 34, date);
      text("time", x, y + 130, w, 30, 22, time);
      text("venue", x, y + 162, w, 37, 22, venue);
    } else if (occasion === "other") {
      text("message", x, y, w, 74, 30, message);
      text("date", x, y + 83, w, 41, 33, date);
      text("venue", x, y + 127, w, 37, 23, venue);
      text("time", x, y + 165, w, 32, 22, time);
    } else {
      text("message", x, y, w, 70, 31, message);
      text("date", x, y + 76, w, 44, 31, date);
      text("time", x, y + 121, w, 33, 22, time);
      text("venue", x, y + 155, w, 44, 23, venue);
    }
  };
  // Each vignette can sit inside a roundel, a stamp, or a full-width illustration.
  // All its pieces remain separate, editable layers.
  const vignette = (x: number, y: number, size: number, color = ink, accent = color) => {
    const part = (asset: Asset, dx: number, dy: number, scale: number, c = color, rot = 0) =>
      square(asset, x + size * dx, y + size * dy, size * scale, c, rot);
    switch (occasion) {
      case "wedding":
        part("doves", 0, -0.05, 0.92);
        part("lily", -0.36, 0.18, 0.32, accent, -34);
        part("lily", 0.36, 0.18, 0.32, accent, 30);
        break;
      case "engagement":
        part("jewel", 0, 0.03, 0.79);
        part("jasmine", -0.32, 0.27, 0.26, accent);
        part("jasmine", 0.31, 0.35, 0.19, accent);
        part("star", 0.45, -0.25, 0.1, accent);
        break;
      case "birthday":
        part("cake", -0.04, 0.07, 0.85);
        part("balloons", 0.31, -0.21, 0.49, accent, 14);
        part("star", -0.38, -0.21, 0.18, accent);
        break;
      case "graduation":
        part("wreath", 0, 0.03, 1, accent);
        part("cap", 0, -0.12, 0.66);
        part("diploma", 0, 0.2, 0.39);
        break;
      case "dinner":
        part("sprout", -0.25, -0.12, 0.59, accent, -24);
        part("tea", 0.09, 0.02, 0.83);
        part("pear", -0.32, 0.28, 0.35, accent, 22);
        break;
      case "corporate":
        part("oval", -0.21, -0.15, 0.53, accent);
        part("city", 0, 0, 1);
        break;
      case "conference":
        part("broadcast", -0.33, 0, 0.33, accent);
        part("broadcast", 0.33, 0, 0.33, accent);
        part("mic", 0, 0, 0.66);
        break;
      case "other":
        part("lantern", 0, 0, 0.91);
        part("star", -0.38, 0.02, 0.21, accent);
        part("star", 0.36, -0.24, 0.16, accent);
        part("star", 0.24, 0.27, 0.1, accent);
        break;
    }
  };
  return {
    board,
    ink,
    paper,
    scene,
    silhouette,
    motif,
    mark,
    occasion,
    pair,
    business,
    party,
    box,
    frame,
    art,
    square,
    photo,
    label,
    title,
    details,
    vignette,
  };
}
export type Layout = (tools: ReturnType<typeof atelier>) => void;
