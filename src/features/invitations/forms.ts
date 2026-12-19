import type { Layout } from "./atelier";

export const forms = {
  grid({ square, box, scene, label, title, details }) {
    box(38, 38, 524, 11);
    label(59, 39, 341, "start");
    title(121, 252, "DM Sans", 115, {
      weight: 700,
      align: "start",
      tracking: -4,
      leading: 0.95,
      x: 38,
      w: 524,
    });
    box(38, 394, 524, 2);
    square("oval", 102, 564, 306, "#ff482c");
    square(scene, 112, 563, 166);
    details(472, 274, 287, "start");
    box(38, 763, 524, 12);
  },
  signal({ square, box, label, title, details, silhouette: mark, ink }) {
    for (let i = 0; i < 7; i++) box(0, i * 35, 234 - i * 26, 19, ink);
    square(mark, 466, 113, 191, "#f5ff51");
    label(267, 51, 498, "end");
    title(335, 191, "Fraunces", 92, { weight: 400, align: "end", tracking: -3 });
    details(577, 51, 498, "end");
  },
  metro({ art, box, square, motif, label, title, details, ink }) {
    for (let i = 0; i < 3; i++)
      art("box", 68 + i * 114, -150, 61, 501, ["#007265", "#e34722", ink][i], 37);
    box(0, 242, 600, 598, "#dbe4e0");
    square(motif, 489, 143, 137);
    label(293, 48, 493, "start");
    title(356, 181, "DM Sans", 85, { weight: 500, caps: true, align: "start", tracking: -1 });
    details(569, 48, 495, "start", "Fraunces");
  },
  eclipse({ square, mark, ink, paper, label, title, details }) {
    square("oval", 498, 21, 541, ink);
    square("oval", 409, -29, 397, "#ffecbb");
    square(mark, 417, 70, 154);
    label(126, 41, 223, "start");
    title(325, 216, "Fraunces", 96, { tracking: -3, weight: 700, italic: true });
    details(566, 49, 502, "middle", "Fraunces");
    square("orbit", 43, 831, 199, ink);
    square("oval", 32, 815, 100, paper);
  },
  tessera({ art, square, silhouette: scene, ink, paper, label, title, details }) {
    for (let i = 0; i < 4; i++) {
      const x = i * 150;
      art("arch", x, 0, 150, 211, i % 2 ? "#ef8660" : ink, i % 2 ? 180 : 0);
      square(i === 1 ? "star" : i === 2 ? scene : "orbit", x + 75, 111, 108, paper);
    }
    title(258, 197, "Cormorant", 97, { weight: 700, caps: true });
    label(466);
    details(518, 67, 466, "middle", "Cormorant");
    for (let i = 0; i < 8; i++) art("arch", 75 * i, 771, 75, 76, i % 2 ? ink : "#ef8660");
  },
  ripple({ art, square, motif, ink, label, title, details }) {
    for (let i = 0; i < 10; i++) art("orbit", -387 + i * 23, -333 + i * 19, 578, 563, ink, 0, 0.9);
    for (let i = 0; i < 8; i++) art("orbit", 403 + i * 12, 539 + i * 10, 320, 465, ink);
    square(motif, 469, 125, 141);
    label(298, 140, 403, "end");
    title(368, 171, "DM Sans", 96, { align: "end", weight: 700, tracking: -3 });
    details(572, 53, 321, "start", "DM Sans");
  },
  regency({ frame, art, square, mark, label, title, details }) {
    frame(31, 2);
    frame(39, 1);
    art("filigree", 177, 68, 246, 99, "#926d38");
    label(198);
    title(276, 206, "Cormorant", 104, { italic: true, x: 79, w: 442 });
    details(483, 87, 426, "middle", "Cormorant");
    square(mark, 300, 728, 65);
    for (const x of [110, 365]) art("rule", x, 728, 125, 1);
  },
  laurel({ square, art, silhouette: scene, label, title, details }) {
    square("wreath", 300, 193, 293, "#dfba72");
    square(scene, 300, 190, 146);
    art("rule", 84, 362, 432, 1);
    label(383);
    title(440, 132, "Fraunces", 75, { weight: 400 });
    details(586, 76, 448, "middle", "Fraunces");
  },
  portico({ art, square, box, label, title, details, motif }) {
    for (const x of [31, 513]) {
      art("archway", x, 62, 56, 716, "#af8361");
      box(x - 6, 772, 68, 11);
    }
    square(motif, 300, 155, 142);
    label(255, 106, 388);
    title(317, 183, "DM Sans", 66, { x: 107, w: 386, caps: true, tracking: 2, weight: 400 });
    details(527, 110, 380, "middle", "Cormorant");
  },
  orbits({ square, art, ink, mark, label, title, details }) {
    for (const r of [-31, -18, 9]) art("orbit", 52, 94, 495, 184, ink, r, 0.65);
    square("oval", 300, 187, 204, "#15183b");
    square("orbit", 300, 187, 205);
    square(mark, 300, 184, 145);
    square("star", 138, 90, 48);
    square("star", 508, 257, 65);
    label(400);
    title(446, 145, "Cormorant", 97, { italic: true });
    details(596, 60, 480, "middle", "Cormorant");
  },
  aurora({ art, square, silhouette: scene, label, title, details }) {
    label(67, 53, 494, "start");
    title(131, 189, "Fraunces", 90, { align: "start", weight: 400 });
    details(339, 54, 489, "start");
    square("beams", 416, 702, 423, "#d26942");
    square("oval", 416, 707, 265, "#f29363");
    square(scene, 416, 598, 110);
    art("hill", 0, 659, 600, 181, "#ad5c74");
    art("wave", 0, 668, 600, 174);
    square("star", 91, 626, 58);
  },
  midnight({ square, art, motif, ink, label, title, details }) {
    square("moon", 143, 143, 201);
    for (const [x, y, s] of [
      [269, 70, 21],
      [308, 155, 47],
      [476, 82, 43],
      [83, 327, 58],
      [162, 252, 25],
      [365, 202, 13],
      [523, 227, 23],
      [469, 763, 67],
      [542, 689, 33],
    ])
      square("star", x, y, s, "#e8c378");
    art("rule", 285, 118, 64, 1, ink, 54);
    art("rule", 313, 115, 156, 1, ink, -24);
    square(motif, 445, 273, 103, ink);
    label(351, 94, 455, "end");
    title(407, 156, "DM Sans", 81, { align: "end", tracking: -2 });
    details(589, 54, 362, "start");
  },
  portrait({ photo, art, mark, label, title, details }) {
    photo(110, 41, 380, 329, "arch", "#bf9176");
    art(mark, 267, 373, 66, 66);
    label(444);
    title(484, 104, "Cormorant", 88, { italic: true });
    details(597, 61, 478, "middle", "Cormorant");
  },
  vista({ photo, box, square, silhouette, motif, label, title, details }) {
    photo(0, 0, 600, 347, "square", "#457c72", 0, silhouette);
    label(369, 46, 369, "start");
    square(motif, 517, 407, 82);
    title(437, 128, "DM Sans", 73, { weight: 500, align: "start", tracking: -2 });
    details(581, 46, 502, "start");
    box(46, 799, 502, 2);
  },
  film({ art, photo, square, mark, motif, label, title, details }) {
    art("box", 45, 48, 327, 358, "#fff9e9", -8);
    photo(61, 63, 294, 284, "square", "#a45c3f", -8, motif);
    square(mark, 476, 161, 147, undefined, 11);
    label(274, 391, 176, "middle", undefined, { tracking: 1, size: 18 });
    title(409, 160, "Caveat", 104, { rotation: -4 });
    details(586, 52, 496, "middle", "Fraunces");
  },
  alindi({ box, art, square, mark, ink, paper, label, title, details }) {
    box(0, 0, 122, 840, "#b53229");
    box(14, 0, 6, 840, paper);
    box(26, 0, 68, 840, "#251d24");
    art("cloth", -360, 390, 840, 60, paper, 90);
    box(104, 0, 6, 840, "#edb94f");
    for (let i = 0; i < 3; i++) box(130 + i * 7, 0, 3, 840, i === 1 ? ink : "#b53229");
    square(mark, 371, 163, 172, ink);
    label(285, 184, 366);
    title(351, 182, "Fraunces", 79, { x: 182, w: 375, weight: 600 });
    details(555, 189, 359);
  },
  basket({ square, silhouette: motif, ink, paper, label, title, details }) {
    for (const [x, y, r] of [
      [34, 74, 286],
      [568, 87, 303],
      [12, 832, 198],
      [576, 841, 230],
    ])
      square("braid", x, y, r, "#e7a454");
    square("braid", 300, 164, 283);
    square("oval", 300, 164, 179, paper);
    square(motif, 300, 162, 126, ink);
    label(340);
    title(397, 146, "DM Sans", 77, { weight: 700, tracking: -2 });
    details(554, 88, 424, "middle", "Fraunces");
  },
  coast({ art, box, ink, vignette, label, title, details }) {
    art("archway", 84, 27, 432, 320, "#337781");
    vignette(300, 210, 198, ink, "#b66c35");
    box(0, 346, 600, 5);
    art("cloth", 0, 356, 600, 38, "#b66c35");
    label(429);
    title(475, 113, "Cormorant", 88, { weight: 600, italic: true });
    details(599, 64, 472, "middle", "Cormorant");
  },
} satisfies Record<string, Layout>;
