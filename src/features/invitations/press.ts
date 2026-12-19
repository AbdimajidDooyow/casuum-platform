import type { Layout } from "./atelier";

export const press = {
  comic({ art, square, mark, scene, label, title, details, ink }) {
    art("flash", -137, -225, 840, 539, "#f74958", -5);
    square("oval", 302, 121, 200, "#fff27c");
    square(scene, 302, 119, 154, ink, -9);
    title(346, 169, "DM Sans", 99, { weight: 700, caps: true, tracking: -3, rotation: -5 });
    label(537, 45, 311, "start");
    square(mark, 493, 651, 157, ink, 13);
    details(581, 45, 344, "start", "Fraunces");
  },
  bloom({ square, label, title, details, motif, ink }) {
    square("floret", 520, 61, 365, "#fe74ad", 16);
    square("floret", 67, 709, 400, "#da4e3a");
    square(motif, 509, 71, 126, "#482ab5", 10);
    square("floret", 151, 759, 124, "#ffbc29");
    label(94, 45, 289, "start");
    square("star", 264, 212, 115, ink);
    title(284, 220, "Fraunces", 106, { weight: 700, italic: true, tracking: -3 });
    details(550, 262, 295, "end", "Fraunces");
  },
  cutout({ square, art, box, label, title, details, mark }) {
    art("box", -19, 73, 392, 86, "#faffb7", -8);
    label(103, 49, 280, "start", undefined, { rotation: -8 });
    square("flash", 473, 123, 228, "#bffe9c", 11);
    square(mark, 469, 121, 124);
    art("box", 10, 261, 581, 225, "#fff4e5", 4);
    title(275, 194, "Caveat", 118, { rotation: 4, weight: 700 });
    box(0, 544, 600, 296, "#291c4c");
    details(576, 68, 464, "middle", "DM Sans", "#faffb7");
    art("lace", 0, 543, 600, 23, "#ff9c73");
  },
  bookplate({ art, square, frame, ink, silhouette: scene, label, title, details }) {
    frame(28, 3);
    frame(38, 1);
    art("grain", 0, 0, 600, 840, ink, 0, 0.055);
    for (const x of [62, 538]) for (const y of [62, 778]) square("star", x, y, 39);
    square("wreath", 300, 178, 206);
    square(scene, 300, 180, 111);
    label(298);
    title(351, 167, "Cormorant", 91, { x: 75, w: 450, weight: 700 });
    details(523, 90, 420, "middle", "Cormorant");
    art("filigree", 242, 728, 116, 52);
  },
  postal({ box, art, square, ink, paper, mark, label, title, details }) {
    for (let i = 0; i < 16; i++)
      for (const y of [0, 820]) art("box", i * 40 - 10, y, 19, 20, i % 2 ? ink : "#ae372b", 26);
    box(406, 70, 139, 160, "#b63d32");
    for (let i = 0; i < 10; i++)
      for (const x of [406, 545]) square("oval", x, 77 + i * 16, 10, paper);
    square(mark, 476, 150, 101, paper);
    square("orbit", 388, 207, 156, ink, -10, 0.66);
    for (let i = 0; i < 3; i++) art("loops", 260, 157 + i * 12, 236, 64, ink, -10, 0.56);
    label(103, 49, 269, "start");
    title(305, 193, "Fraunces", 89, { align: "start", weight: 500, italic: true });
    box(49, 526, 499, 1);
    details(556, 49, 499, "start");
  },
  lino({ square, art, box, label, title, details, ink, vignette }) {
    art("grain", 0, 0, 600, 840, ink, 0, 0.068);
    square("beams", 300, 185, 380, ink, 0, 0.6);
    square("oval", 300, 186, 277, "#a82e20");
    vignette(300, 179, 228);
    box(34, 381, 532, 6);
    label(408);
    title(454, 131, "DM Sans", 77, { caps: true, weight: 700, tracking: -2 });
    details(591, 58, 484, "middle", "Fraunces");
    box(34, 806, 532, 4);
  },
  folio({ box, square, silhouette: scene, label, title, details }) {
    label(39, 46, 352, "start");
    box(46, 95, 502, 7);
    title(116, 291, "Fraunces", 125, { weight: 400, align: "start", tracking: -3, leading: 0.94 });
    box(46, 446, 502, 1);
    square("oval", 108, 666, 273, "#f69852");
    square(scene, 119, 651, 145);
    details(504, 271, 277, "start");
  },
  margin({ box, art, square, mark, label, title, details }) {
    box(0, 0, 131, 840);
    art("grain", 0, 0, 600, 840, "#ffffff", 0, 0.036);
    square(mark, 66, 93, 97, "#f4ede3");
    for (let i = 0; i < 3; i++) box(26, 742 + i * 13, 78, 2, "#f4ede3");
    label(121, 173, 372, "end");
    title(204, 278, "Cormorant", 103, { align: "end", x: 162, w: 388, italic: true });
    box(171, 512, 373, 2);
    details(547, 171, 373, "end", "Cormorant");
  },
  column({ art, square, box, label, title, details, motif }) {
    square("oval", 300, 95, 344, "#f3a4b0");
    square(motif, 300, 103, 190, "#322333");
    box(49, 312, 502, 1);
    label(324);
    box(49, 376, 502, 1);
    title(393, 160, "DM Sans", 74, { weight: 400, tracking: -2 });
    details(577, 63, 474, "middle", "Fraunces");
    art("rule", 49, 793, 502, 4);
  },
  bend({ art, square, scene, label, title, details, ink }) {
    art("arch", 277, -151, 369, 477, "#5270bd", 180);
    art("arch", 332, -33, 261, 279, "#f4c897", 180);
    square(scene, 461, 114, 156, ink);
    label(79, 45, 215, "start");
    title(363, 174, "DM Sans", 90, { align: "start", weight: 700, tracking: -3 });
    details(590, 48, 507, "start");
  },
  offset({ box, art, square, silhouette: mark, label, title, details }) {
    box(0, 0, 600, 157, "#f47c64");
    square("oval", 300, 156, 215, "#ffd591");
    square(mark, 299, 157, 140, "#232134");
    label(306);
    title(381, 158, "Fraunces", 89, { weight: 400, italic: true });
    details(553, 68, 464, "middle", "DM Sans");
    art("rule", 240, 790, 120, 3);
  },
  pool({ square, art, motif, label, title, details }) {
    art("wave", -48, 483, 756, 393, "#6ab8b7", -6);
    art("wave", -56, 603, 730, 287, "#167776", 6);
    art("wave", 0, 674, 600, 170);
    square("oval", 459, 659, 241, "#fff5d9");
    square(motif, 460, 660, 142);
    label(60);
    title(134, 173, "Cormorant", 91, { weight: 500, caps: true });
    details(317, 54, 492, "middle", "Cormorant");
  },
  jukebox({ art, square, ink, paper, silhouette: scene, label, title, details }) {
    for (const x of [22, 558])
      for (let i = 0; i < 20; i++) square("oval", x + 10, i * 41 + 32, 15, i % 2 ? ink : "#e27549");
    art("fan", 130, 20, 340, 163, "#f8ae47");
    art("oval", 171, 91, 258, 165, ink);
    square(scene, 300, 174, 133, paper);
    label(276);
    title(335, 181, "Fraunces", 91, { italic: true, rotation: -5, x: 74, w: 452, weight: 700 });
    details(537, 90, 420, "middle", "Fraunces");
    for (let i = 0; i < 3; i++) art("rule", 151 + i * 33, 758 + i * 9, 298 - i * 66, 3);
  },
  vinyl({ square, box, mark, label, title, details, ink, paper }) {
    square("oval", 409, 71, 504, ink);
    for (let i = 0; i < 8; i++) square("orbit", 409, 71, 452 - i * 22, paper, 0, 0.35);
    square("oval", 409, 71, 207, "#ff7951");
    square(mark, 409, 87, 122, ink);
    label(210, 39, 164, "start", ink, { size: 18, tracking: 1 });
    title(350, 170, "DM Sans", 97, { weight: 700, caps: true, align: "start", tracking: -3 });
    box(46, 542, 508, 6);
    details(578, 46, 508, "start", "Fraunces");
  },
  soda({ art, square, box, mark, label, title, details }) {
    for (const y of [0, 774]) art("check", 0, y, 600, 116, "#e25640");
    box(0, 66, 600, 708, "#fdf2d8");
    label(110);
    title(157, 156, "Caveat", 110, { weight: 700, rotation: -4 });
    square("scallop", 300, 407, 161, "#ef6950");
    square(mark, 300, 407, 111, "#fff1c5");
    for (const x of [66, 400]) for (let i = 0; i < 3; i++) box(x, 393 + i * 13, 135, 3);
    details(519, 62, 476, "middle", "DM Sans");
  },
  whisper({ square, scene, label, title, details }) {
    square(scene, 300, 142, 86, "#96664d");
    label(238, 76, 448, "middle", undefined, { size: 18, tracking: 6, weight: 500 });
    title(306, 195, "Cormorant", 95, { weight: 400, italic: true });
    details(534, 91, 418, "middle", "Cormorant");
  },
  reed({ art, box, silhouette: mark, label, title, details }) {
    box(69, 64, 2, 710, "#566f58");
    art(mark, 113, 74, 106, 106);
    label(199, 116, 414, "start");
    title(262, 218, "DM Sans", 79, { weight: 400, tracking: -2, align: "start", x: 113, w: 428 });
    details(553, 116, 414, "start");
  },
  pause({ art, square, motif, label, title, details }) {
    label(63, 55, 488, "end");
    title(155, 191, "Fraunces", 78, { weight: 400, align: "end" });
    art("rule", 55, 441, 346, 1);
    square(motif, 484, 440, 113, "#db916e");
    details(568, 55, 488, "end");
  },
} satisfies Record<string, Layout>;
