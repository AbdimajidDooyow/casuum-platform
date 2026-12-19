import type { Template, Design } from "./catalog";
import type { Asset, Layer, Board } from "./document";
// These original keys, layout data and ordering also drive the public sample collection.
export const templates: Template[] = [
  {
    key: "garden-letter",
    style: "Botanical",
    name: "Garden Letter",
    occasion: "wedding",
    paper: "#f6eedb",
    ink: "#702638",
    layout: "arch",
    motif: "vine",
  },
  {
    key: "silk-knot",
    style: "Romantic",
    name: "Silk Knot",
    occasion: "engagement",
    paper: "#f5ddd5",
    ink: "#643431",
    layout: "frame",
    motif: "knot",
  },
  {
    key: "tidal-vows",
    style: "Watercolor",
    name: "Tidal Vows",
    occasion: "wedding",
    paper: "#e7efef",
    ink: "#204658",
    layout: "side",
    motif: "tide",
  },
  {
    key: "night-garden",
    style: "Luxury",
    name: "Night Garden",
    occasion: "wedding",
    paper: "#213a32",
    ink: "#f2dfae",
    layout: "column",
    motif: "palm",
  },
  {
    key: "ribbon-day",
    style: "Playful",
    name: "Ribbon Day",
    occasion: "birthday",
    paper: "#ffd9b3",
    ink: "#783a27",
    layout: "poster",
    motif: "ribbon",
  },
  {
    key: "candle-song",
    style: "Illustrated",
    name: "Candle Song",
    occasion: "birthday",
    paper: "#faf1d0",
    ink: "#713c46",
    layout: "column",
    motif: "candles",
  },
  {
    key: "confetti-cut",
    style: "Pop",
    name: "Confetti Cut",
    occasion: "birthday",
    paper: "#efcbd2",
    ink: "#472739",
    layout: "ticket",
    motif: "confetti",
  },
  {
    key: "laurel-press",
    style: "Letterpress",
    name: "Laurel Press",
    occasion: "graduation",
    paper: "#e9e5cf",
    ink: "#314735",
    layout: "frame",
    motif: "laurel",
  },
  {
    key: "open-chapter",
    style: "Editorial",
    name: "Open Chapter",
    occasion: "graduation",
    paper: "#e6eaf3",
    ink: "#243b63",
    layout: "side",
    motif: "pages",
  },
  {
    key: "the-commencement",
    style: "Modern",
    name: "Commencement",
    occasion: "graduation",
    paper: "#2a3044",
    ink: "#f2e7c9",
    layout: "poster",
    motif: "steps",
  },
  {
    key: "olive-table",
    style: "Botanical",
    name: "Olive Table",
    occasion: "dinner",
    paper: "#e2e3c9",
    ink: "#3f4b2e",
    layout: "column",
    motif: "olive",
  },
  {
    key: "supper-club",
    style: "Retro",
    name: "Supper Club",
    occasion: "dinner",
    paper: "#773831",
    ink: "#fcdfba",
    layout: "ticket",
    motif: "plate",
  },
  {
    key: "linen-fold",
    style: "Minimalist",
    name: "Linen Fold",
    occasion: "dinner",
    paper: "#efe4d9",
    ink: "#64483c",
    layout: "side",
    motif: "linen",
  },
  {
    key: "assembly",
    style: "Swiss",
    name: "Assembly",
    occasion: "conference",
    paper: "#ecede6",
    ink: "#293d36",
    layout: "poster",
    motif: "assembly",
  },
  {
    key: "the-forum",
    style: "Graphic",
    name: "The Forum",
    occasion: "conference",
    paper: "#d6e5e5",
    ink: "#213a4c",
    layout: "arch",
    motif: "forum",
  },
  {
    key: "formal-note",
    style: "Classic",
    name: "Formal Note",
    occasion: "corporate",
    paper: "#eeebe1",
    ink: "#373a40",
    layout: "frame",
    motif: "seal",
  },
  {
    key: "exchange",
    style: "Editorial",
    name: "Exchange",
    occasion: "corporate",
    paper: "#222f3a",
    ink: "#dee6d5",
    layout: "side",
    motif: "exchange",
  },
  {
    key: "moonrise",
    style: "Celestial",
    name: "Moonrise",
    occasion: "engagement",
    paper: "#302c42",
    ink: "#f4dbc1",
    layout: "arch",
    motif: "moon",
  },
  {
    key: "coastal-post",
    style: "Photographic",
    name: "Coastal Post",
    occasion: "other",
    paper: "#e4ebda",
    ink: "#355b58",
    layout: "ticket",
    motif: "stamp",
  },
  {
    key: "gathered-thread",
    style: "Cultural",
    name: "Gathered Thread",
    occasion: "other",
    paper: "#f1e3c4",
    ink: "#623c2e",
    layout: "frame",
    motif: "weave",
  },
];
export const findTemplate = (key: string) => templates.find((t) => t.key === key);

export function createOriginalBoard(t: Template, d: Design = {}): Board {
  const layers: Layer[] = [];
  let paper = t.paper,
    ink = t.ink;
  const add = (
    kind: Layer["kind"],
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    extra: Partial<Layer> = {},
  ) => layers.push({ id: "l" + layers.length, kind, x, y, w, h, color, ...extra });
  const art = (
    art: Asset,
    x: number,
    y: number,
    w: number,
    h: number,
    color = ink,
    rotation = 0,
    opacity = 1,
  ) => add("art", x, y, w, h, d.accent || color, { art, rotation, opacity });
  const words = (
    field: Layer["field"],
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    extra: Partial<Layer> = {},
  ) => add("text", x, y, w, h, ink, { field, font: "DM Sans", size, weight: 500, ...extra });
  const label = (y: number, x = 60, w = 480, align: Layer["align"] = "middle") =>
    words("occasion", x, y, w, 42, 21, { tracking: 5, caps: true, align, weight: 700 });
  const title = (
    y: number,
    h: number,
    font: Layer["font"] = "Cormorant",
    size = 106,
    extra: Partial<Layer> = {},
  ) =>
    words("title", 52, y, 496, h, size, {
      font: d.font === "sans" ? "DM Sans" : font,
      leading: 0.97,
      weight: 600,
      ...extra,
    });
  const details = (
    y: number,
    x = 53,
    w = 494,
    align: Layer["align"] = "middle",
    font: Layer["font"] = "DM Sans",
  ) => {
    words("message", x, y, w, 83, 29, { font: "Cormorant", italic: true, align });
    words("date", x, y + 89, w, 42, 29, { font, align, weight: 700 });
    words("time", x, y + 131, w, 35, 22, { align, tracking: 2 });
    words("venue", x, y + 169, w, 53, 23, { align });
  };
  const star = (x: number, y: number, r: number, color = ink) => art("star", x, y, r, r, color);
  switch (t.key) {
    case "garden-letter":
      paper = "#fffaec";
      ink = "#521928";
      art("olive", -65, -43, 305, 247, "#445c35", 90);
      art("palm", 357, -87, 320, 320, "#758450", 134);
      art("poppy", 356, -98, 288, 286, "#df3a2b", 17);
      art("poppy", -73, -17, 246, 228, "#f14a34", -22);
      art("iris", 162, -97, 186, 204, "#eea267", 8);
      art("olive", 383, 626, 299, 310, "#495929", 13);
      art("poppy", 443, 672, 207, 214, "#df372a");
      art("palm", -95, 609, 301, 309, "#828537", -75);
      art("iris", -55, 691, 229, 239, "#f18e59");
      label(194);
      title(247, 191, "Cormorant", 111, { italic: true });
      details(448, 89, 422);
      break;
    case "silk-knot":
      paper = "#fff3ee";
      ink = "#971b37";
      art("bow", 129, 33, 342, 245);
      label(274);
      title(325, 178, "Caveat", 112);
      details(518);
      art("heart", 283, 762, 34, 34);
      break;
    case "tidal-vows":
      paper = "#f6f6e9";
      ink = "#123b50";
      art("wash", -125, 555, 756, 498, "#76b8be");
      art("wash", 134, 630, 647, 310, "#235283", 0, 0.72);
      art("wash", -220, -199, 615, 410, "#b6dcdb");
      art("wash", 328, 32, 294, 230, "#ffd29d", 0, 0.68);
      art("dhow", 373, 88, 191, 170);
      label(144, 56, 281, "start");
      title(266, 179, "Cormorant", 98, { align: "start", italic: true });
      details(450, 55, 490, "start");
      break;
    case "night-garden":
      paper = "#102d27";
      ink = "#ffe4a5";
      art("palm", -104, -98, 339, 341, "#33775b", 93);
      art("palm", 422, -102, 291, 298, "#b79e58", -180);
      art("palm", 296, 568, 452, 423, "#37785d", 4);
      art("palm", -148, 514, 403, 456, "#bda45b", -90);
      art("filigree", 214, 68, 172, 123);
      label(204);
      title(256, 178, "Cormorant", 94, { caps: true, weight: 400 });
      details(446, 115, 370, "middle", "Cormorant");
      break;
    case "ribbon-day":
      paper = "#ffd1dd";
      ink = "#ac163b";
      art("cherry", 362, -15, 230, 231, ink, 17);
      art("bow", -12, 549, 216, 284, ink, -20);
      star(57, 45, 62);
      star(456, 419, 60);
      label(123, 47, 296, "start");
      title(234, 218, "Fraunces", 113, { rotation: -9, weight: 700 });
      details(481, 194, 340, "end", "Fraunces");
      break;
    case "candle-song":
      paper = "#fff3bb";
      ink = "#1a4cac";
      art("cake", 128, 32, 344, 269);
      star(71, 79, 57, "#ff6e32");
      star(453, 177, 88, "#ff6e32");
      label(309);
      title(353, 162, "Caveat", 120);
      details(519);
      art("check", 0, 773, 600, 600, "#5987d4");
      break;
    case "confetti-cut":
      paper = "#ffe66e";
      ink = "#402073";
      art("wave", -15, 507, 630, 333, "#ff90ab");
      art("sun", 330, -86, 337, 321, "#fe562c");
      art("heart", 417, 14, 145, 133, "#ffe66e", 14);
      label(73, 44, 290, "start");
      title(225, 236, "DM Sans", 107, { weight: 700, caps: true, tracking: -3, align: "start" });
      star(424, 453, 135);
      details(504, 56, 382, "start");
      break;
    case "laurel-press":
      art("olive", 104, 42, 192, 200, ink, -31);
      art("olive", 304, 42, 192, 200, ink, 56);
      star(267, 111, 68);
      label(288);
      art("rule", 93, 346, 414, 2);
      title(367, 156, "Cormorant", 97, { caps: true });
      details(526, 75, 450, "middle", "Cormorant");
      break;
    case "open-chapter":
      paper = "#fffaf3";
      ink = "#142584";
      art("box", 0, 0, 600, 269, ink);
      words("date", 40, 25, 520, 151, 83, {
        font: "Fraunces",
        color: paper,
        align: "start",
        italic: true,
      });
      words("occasion", 40, 192, 520, 45, 25, {
        tracking: 4,
        align: "start",
        color: paper,
        caps: true,
      });
      title(299, 222, "DM Sans", 97, { weight: 700, align: "start", tracking: -3 });
      art("rule", 52, 543, 496, 3);
      words("message", 52, 559, 496, 107, 32, { align: "start", font: "Cormorant" });
      words("venue", 52, 692, 376, 92, 29, { align: "start" });
      star(449, 673, 106, "#ff492d");
      break;
    case "the-commencement":
      paper = "#222341";
      ink = "#f7edcc";
      art("sun", 76, -253, 455, 479, "#ffb073");
      label(262);
      title(312, 181, "Fraunces", 97, { italic: true });
      details(514);
      art("rule", 60, 775, 480, 2);
      break;
    case "olive-table":
      paper = "#f5efcf";
      ink = "#313f19";
      art("olive", 138, 24, 319, 293, "#6d792a", 15);
      label(313);
      title(357, 148, "Cormorant", 110, { italic: true });
      details(510, 52, 496, "middle", "Fraunces");
      art("rule", 247, 769, 106, 2);
      break;
    case "supper-club":
      paper = "#fff0d6";
      ink = "#a62119";
      art("check", 0, 0, 600, 840, "#d64534");
      art("oval", 19, 17, 562, 806, paper);
      label(106);
      title(165, 164, "Fraunces", 94, { italic: true, rotation: -6 });
      art("plate", 188, 320, 224, 177);
      details(505, 118, 364, "middle", "Fraunces");
      break;
    case "linen-fold":
      paper = "#f8f6ee";
      ink = "#331e15";
      label(59, 54, 490, "start");
      art("rule", 54, 127, 489, 1);
      art("olive", 316, 144, 218, 203);
      title(346, 154, "Cormorant", 93, { align: "start", weight: 400 });
      details(525, 54, 490, "start");
      break;
    case "assembly":
      paper = "#fe562d";
      ink = "#201914";
      label(42, 45, 500, "start");
      title(107, 261, "DM Sans", 129, { align: "start", tracking: -4, weight: 700 });
      for (let i = 0; i < 5; i++) art("rule", 46, 394 + i * 23, 508 - i * 64, 14);
      details(540, 46, 508, "start");
      break;
    case "the-forum":
      paper = "#c3e9fa";
      ink = "#163577";
      art("arch", 145, -136, 484, 469, "#293cb6", 180);
      star(249, 2, 280, "#ecff82");
      label(339);
      title(383, 151, "DM Sans", 86, { tracking: -3, weight: 700 });
      details(549);
      break;
    case "formal-note":
      art("filigree", 235, 88, 130, 110);
      label(232);
      title(313, 154, "Cormorant", 85, { weight: 400, tracking: 2 });
      details(473);
      art("rule", 235, 738, 130, 1);
      break;
    case "exchange":
      label(41, 46, 490, "start");
      art("rule", 47, 109, 506, 1);
      title(135, 272, "Fraunces", 99, { align: "start", weight: 400 });
      art("rule", 47, 436, 506, 1);
      art("sun", -121, 571, 384, 384, "#f57343");
      details(481, 238, 307, "end");
      break;
    case "moonrise":
      paper = "#211935";
      ink = "#ffe3b3";
      art("moon", 185, 40, 215, 221);
      star(96, 193, 37);
      star(437, 97, 63);
      star(387, 222, 22);
      label(287);
      title(332, 168, "Cormorant", 109, { italic: true });
      details(507);
      art("wave", 0, 725, 600, 120, "#674477");
      break;
    case "coastal-post":
      paper = "#e9ede3";
      ink = "#103935";
      add("photo", 34, 34, 532, 375, ink, { mask: "arch" });
      art("sun", 429, 60, 117, 117, "#e7703a");
      title(390, 154, "Caveat", 104, { rotation: -4 });
      details(548, 54, 492, "middle", "Fraunces");
      break;
    case "gathered-thread":
      paper = "#fff0cc";
      ink = "#612015";
      for (const y of [0, 708]) {
        art("box", 0, y, 600, 132, "#b53420");
        art("cloth", 0, y + 16, 600, 100, paper);
        art("cloth", 0, y + 39, 600, 54, "#161e29");
      }
      label(181);
      title(239, 175, "Fraunces", 84);
      details(422);
      break;
  }
  return { version: 2, paper, layers, envelope: ink, seal: paper };
}
