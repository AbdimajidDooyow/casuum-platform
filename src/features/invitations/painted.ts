import type { Layout } from "./atelier";

export const painted = {
  orchard({ square, art, box, label, title, details, silhouette, business }) {
    // A cut-paper garden grows up to meet a borderless masthead.
    label(61);
    title(127, 181, business ? "DM Sans" : "Fraunces", 96, { italic: !business, weight: 500 });
    box(242, 334, 116, 2, "#8d5236");
    details(351, 77, 446, "middle", "Cormorant");
    square("oval", 300, 682, 225, "#ffbb70");
    square(silhouette, 300, 648, 146);
    for (const [x, y, r] of [
      [62, 652, -22],
      [528, 686, 25],
      [180, 824, 15],
      [418, 817, -6],
    ]) {
      art("sprout", x - 110, y - 132, 220, 287, "#436336", r);
      square("poppy", x - 24, y + 46, 162, "#cf382e", r);
      square("jasmine", x + 56, y + 15, 82, "#ae324a", r + 14);
    }
    square("iris", 295, 831, 164, "#dc551e");
  },
  fern({ art, square, box, scene, label, title, details, ink }) {
    for (const [x, y, r, c] of [
      [-160, -110, 93, "#448870"],
      [-200, 208, 25, "#88aa6e"],
      [-115, 557, -57, "#42846d"],
      [406, 650, 17, "#488562"],
    ] as const)
      art("palm", x, y, 343, 363, c, r);
    square(scene, 461, 141, 155, "#f0bd69");
    label(233, 163, 380, "end");
    box(166, 286, 377, 2, ink);
    title(306, 211, "Fraunces", 83, { align: "end", x: 147, w: 401, weight: 400 });
    details(527, 170, 373, "end", "Cormorant");
  },
  herbarium({ art, square, box, ink, motif, mark, label, title, details, business }) {
    label(43, 48, 370, "start");
    square(mark, 507, 64, 67);
    box(48, 111, 506, 2);
    art("sprout", 90, 146, 172, 198, "#60754a", -15);
    art("lily", 223, 138, 158, 199, "#9d4f36", 10);
    square(motif, 458, 237, 137, ink, business ? 0 : 16);
    box(48, 366, 506, 2);
    title(394, 158, "DM Sans", 74, { align: "start", tracking: -2 });
    details(576, 48, 502, "start");
    box(48, 797, 506, 2);
  },
  sonnet({ art, square, title, label, details, mark, ink }) {
    // A valentine folded over a scalloped lining, tied at the foot.
    art("box", 0, 0, 600, 51, "#bb3655");
    art("lace", 0, 48, 600, 54, "#bb3655");
    square(mark, 99, 160, 102, ink, -10);
    label(147, 177, 365, "end");
    title(241, 192, "Caveat", 114, { rotation: -4 });
    details(453, 63, 467, "middle", "Fraunces");
    art("loops", -67, 681, 741, 137, "#bd364f", 3);
    square("bow", 415, 743, 158, ink, 12);
  },
  cameo({ art, square, ink, paper, scene, motif, label, title, details }) {
    art("orbit", 28, 31, 544, 778, "#ecb5a0");
    art("orbit", 39, 41, 522, 758, "#c67970");
    for (const x of [37, 563]) square(motif, x, 422, 61, ink);
    square("scallop", 300, 166, 152, ink);
    square(scene, 300, 166, 106, paper);
    label(263);
    title(309, 168, "Cormorant", 91, { italic: true, w: 420, x: 90 });
    details(488, 132, 336, "middle", "Cormorant");
    square("star", 300, 732, 33);
  },
  keepsake({ art, square, box, label, title, details, silhouette: scene, ink }) {
    art("grain", 0, 0, 600, 840, ink, 0, 0.054);
    art("box", 405, 39, 136, 155, "#efb9bb", 8);
    square(scene, 473, 96, 88, ink, 8);
    for (let i = 0; i < 4; i++) art("loops", 345, 114 + i * 10, 226, 44, ink, 0, 0.5);
    label(82, 56, 290, "start");
    title(239, 215, "Fraunces", 88, { italic: true, align: "start", weight: 400 });
    details(468, 56, 472, "start", "Cormorant");
    box(56, 710, 488, 1);
    art("bow", 361, 672, 178, 141, "#b53554", 18);
  },
  inlet({ art, square, scene, label, title, details }) {
    // Layer the painted headland behind a circular negative space.
    art("wash", -138, -215, 846, 633, "#80c6d6", -14);
    art("wash", 232, -114, 626, 478, "#386c9a", 26);
    art("wash", -90, 66, 722, 221, "#438e95", 5);
    art("wash", 180, 47, 243, 240, "#fff8db");
    square(scene, 300, 166, 127);
    for (let i = 0; i < 3; i++) art("loops", 95, 234 + i * 14, 403, 59, "#286d87", 0, 0.5);
    title(352, 142, "Cormorant", 101, { weight: 500, italic: true });
    label(506);
    details(560, 51, 498, "middle");
  },
  apricot({ art, square, mark, ink, label, title, details }) {
    for (const [x, y, w, c] of [
      [-64, -109, 507, "#ffb34c"],
      [155, -55, 571, "#f18170"],
      [51, 98, 436, "#ffba98"],
    ] as const)
      art("wash", x, y, w, 263, c);
    square("beams", 300, 177, 327, ink, 0, 0.6);
    square("oval", 300, 177, 213, "#ffebbe");
    square(mark, 300, 177, 136);
    label(363);
    title(415, 150, "Fraunces", 83, { weight: 400 });
    details(578, 61, 478, "middle", "Fraunces");
  },
  lagoon({ art, square, motif, label, title, details }) {
    for (const [x, y, s] of [
      [26, 333, 245],
      [48, 614, 303],
      [592, 122, 253],
      [453, 788, 175],
    ]) {
      square("wash", x, y, s * 1.6, "#83c5bb");
      square("wash", x - 7, y, s, "#337878");
      square("iris", x, y, s * 0.63, "#e8ae62", 23, 0.78);
    }
    art("olive", -33, -39, 251, 200, "#597737", 80, 0.8);
    square(motif, 327, 127, 131);
    label(226, 178, 359, "end");
    title(301, 202, "Caveat", 89, { align: "end", x: 155, w: 390 });
    details(509, 189, 357, "end", "Cormorant");
  },
  arcade({ art, square, box, ink, silhouette: scene, label, title, details }) {
    for (const d of [25, 37, 42]) {
      art("arch", d, 22 + d, 600 - 2 * d, 793 - d, ink);
      art("arch", d + 2, 24 + d, 596 - 2 * d, 791 - d, "#171d32");
    }
    art("fan", 145, 66, 310, 170, "#af8745");
    square("oval", 300, 220, 128, "#171d32");
    square(scene, 300, 210, 100);
    label(279);
    title(332, 173, "Cormorant", 87, { caps: true, weight: 500, x: 77, w: 446 });
    details(513, 91, 418, "middle", "Cormorant");
    box(25, 775, 550, 2);
    square("star", 300, 775, 38);
  },
  malachite({ square, art, mark, ink, label, title, details }) {
    for (const [x, y, r] of [
      [139, 12, 132],
      [535, 700, -45],
    ]) {
      for (let i = 0; i < 5; i++)
        art(
          "orbit",
          x - 341 - i * 12,
          y - 104 - i * 12,
          681 + i * 24,
          208 + i * 24,
          "#c39f5f",
          r,
          0.78,
        );
    }
    art("box", 43, 148, 505, 515, "#113832");
    square(mark, 453, 188, 134, ink);
    label(186, 66, 297, "start");
    title(280, 167, "Fraunces", 82, { align: "start", weight: 400 });
    details(458, 64, 401, "start");
    square("star", 473, 687, 86, "#c39f5f");
  },
  pearl({ art, square, box, vignette, label, title, details }) {
    art("grain", 0, 0, 600, 840, "#ffffff", 0, 0.04);
    for (const x of [41, 559])
      for (let i = 0; i < 31; i++) square("oval", x, 45 + i * 25, i % 3 === 0 ? 8 : 3, "#a8864b");
    vignette(300, 174, 208, "#796039", "#b89355");
    label(314);
    box(225, 372, 150, 1, "#997755");
    title(397, 151, "DM Sans", 63, { weight: 400, tracking: 2, x: 88, w: 424 });
    details(559, 88, 424, "middle", "Cormorant");
  },
  sorbet({ square, art, silhouette, label, title, details, ink }) {
    art("wave", 0, 556, 600, 284, "#f77b76");
    square("floret", 60, 817, 262, "#fa4c55", -11);
    square("floret", 560, 740, 259, "#f25281", 9);
    square("scallop", 311, 710, 213, "#fff59a");
    square(silhouette, 311, 709, 139, ink, 8);
    square("star", 68, 83, 72, "#de3350");
    square("star", 516, 91, 49, ink);
    label(73, 116, 367);
    title(162, 196, "Fraunces", 99, { weight: 700, italic: true });
    details(380, 53, 494, "middle", "Fraunces");
  },
  parade({ square, box, art, motif, scene, label, title, details, ink }) {
    art("box", -5, 59, 610, 144, ink, -5);
    ([motif, "star", scene, "star", motif] as const).forEach((asset, i) =>
      square(
        asset,
        66 + i * 117,
        149 - i * 10,
        i % 2 ? 56 : 100,
        i % 2 ? "#ef775d" : "#fff7d4",
        i * 7 - 14,
      ),
    );
    label(254);
    title(318, 206, "Caveat", 115, { weight: 700 });
    details(537, 49, 502, "middle", "Fraunces");
    for (let i = 0; i < 10; i++) box(i * 60, 792 - (i % 2) * 18, 60, 70, i % 2 ? ink : "#ed5032");
  },
  picnic({ art, square, label, title, details, ink, mark }) {
    art("check", 0, 0, 600, 600, "#5b9465");
    art("check", 0, 576, 600, 600, "#5b9465");
    art("box", 55, 52, 490, 737, "#fef4dd");
    art("lace", 55, 785, 490, 30, "#fef4dd");
    square(mark, 299, 187, 183, "#bd4431");
    for (const x of [113, 489]) square("floret", x, 210, 61, ink);
    label(312);
    title(365, 164, "DM Sans", 74, { weight: 700, tracking: -2, x: 84, w: 432 });
    details(542, 94, 412);
  },
  harbor({ art, square, box, label, title, details, silhouette: scene, ink }) {
    square("oval", 422, 74, 225, "#f08c58");
    square(scene, 423, 79, 125);
    label(60, 48, 259, "start");
    title(207, 156, "Fraunces", 96, { align: "start" });
    details(369, 48, 484, "start");
    art("hill", 0, 577, 600, 222, "#d5774a");
    art("wave", 0, 629, 600, 211, "#4c8c90");
    art("wave", 0, 702, 600, 138, ink);
    square("dhow", 136, 658, 153, ink);
    box(68, 763, 181, 2, "#f6c68d");
    box(108, 775, 91, 2, "#f6c68d");
  },
  inkpot({ vignette, art, square, label, title, details }) {
    title(48, 158, "Caveat", 119, { rotation: -4 });
    art("loops", 48, 196, 498, 57, "#ef5c32", -4);
    vignette(180, 416, 278, "#133eae", "#ef5c32");
    square("star", 459, 326, 83);
    square("star", 528, 474, 35, "#ef5c32");
    label(408, 352, 203, "start", undefined, { tracking: 1.5 });
    details(586, 54, 492, "start", "Fraunces");
  },
  pavilion({ art, square, box, label, title, details, mark }) {
    box(0, 0, 600, 315, "#ed975b");
    for (let i = 0; i < 3; i++) {
      art("archway", i * 200, 25, 200, 290, "#a44329");
      square(
        i === 1 ? mark : "palm",
        100 + 200 * i,
        203,
        134,
        i === 1 ? "#50291f" : "#38593a",
        i === 2 ? -66 : 0,
      );
    }
    art("cloth", 0, 317, 600, 33);
    label(382);
    title(427, 158, "Cormorant", 92, { weight: 700 });
    details(595, 51, 498, "middle", "Cormorant");
  },
} satisfies Record<string, Layout>;
