import { expect, it } from "vitest";
import {
  defaultTemplate,
  collections,
  findTemplate,
  occasions,
  templates,
} from "../../src/features/invitations/catalog";
import { templates as originals } from "../../src/features/invitations/originals";
import { styleNames } from "../../src/features/invitations/families";
import { createBoard, withPhoto } from "../../src/features/invitations/compositions";
import { boardSchema } from "../../src/features/invitations/document";

it("retains the original keys and gives each new design a stable database key", () => {
  expect(originals).toHaveLength(20);
  expect(occasions).toHaveLength(8);
  expect(styleNames).toHaveLength(18);
  expect(new Set(templates.map((t) => t.key)).size).toBe(templates.length);
  for (const t of templates) {
    expect(t.key).toMatch(/^[a-z][a-z0-9-]{0,60}$/);
    expect(findTemplate(t.key)).toBe(t);
  }
  expect(findTemplate("unknown")).toBeUndefined();
});

it.each(occasions)(
  "isolates %s and offers distinct art, title treatments and layouts",
  (occasion) => {
    const groups = collections(occasion);
    expect(groups.map((g) => g.style)).toEqual(styleNames);
    const items = groups.flatMap((g) => g.items);
    expect(items.length).toBeGreaterThanOrEqual(54);
    expect(new Set(items.map((t) => t.name)).size).toBe(items.length);
    for (const { style, items } of groups) {
      const editions = items.filter((t) => t.family);
      expect(editions.length).toBeGreaterThanOrEqual(3);
      const art = new Set<string>(),
        titles = new Set<string>(),
        type = new Set<string>();
      for (const t of editions) {
        expect(t.occasion).toBe(occasion);
        expect(t.style).toBe(style);
        const b = createBoard(t);
        expect(b.occasion).toBe(occasion);
        expect(b.layers.every((l) => !l.locked)).toBe(true);
        const words = b.layers.filter((l) => l.kind === "text");
        const title = words.find((l) => l.field === "title")!;
        titles.add([title.x, title.y, title.w, title.h, title.align].join());
        type.add([title.font, title.weight, title.caps, title.italic].join());
        art.add(
          b.layers
            .filter((l) => l.kind !== "text")
            .map((l) => (l.kind === "photo" ? l.mask : l.art))
            .join(),
        );
        expect(words.map((l) => l.field).sort()).toEqual([
          "date",
          "message",
          "occasion",
          "time",
          "title",
          "venue",
        ]);
        for (const l of words)
          expect(l.x >= 30 && l.y >= 30 && l.x + l.w <= 570 && l.y + l.h <= 810, t.key).toBe(true);
        if (style === "Photographic") expect(b.layers.some((l) => l.kind === "photo")).toBe(true);
        const photo = withPhoto(b);
        expect(boardSchema.safeParse(photo).success, t.key).toBe(true);
        const cover = photo.layers.find((l) => l.kind === "photo")!;
        for (const text of words) {
          expect(
            cover.x + cover.w <= text.x ||
              text.x + text.w <= cover.x ||
              cover.y + cover.h <= text.y ||
              text.y + text.h <= cover.y,
            t.key + " / " + text.field,
          ).toBe(true);
        }
        expect(withPhoto(photo)).toBe(photo);
        expect(createBoard(t)).toEqual(b);
      }
      for (const signatures of [art, titles, type])
        expect(signatures.size, style).toBeGreaterThanOrEqual(3);
    }
    const paused = items.map((t) => t.key);
    expect(collections(occasion, paused)).toEqual([]);
    const blank = defaultTemplate(occasion, paused);
    expect(blank.occasion).toBe(occasion);
    expect(findTemplate(blank.key)).toEqual(blank);
    expect(createBoard(blank).layers).toEqual([]);
    expect(defaultTemplate(occasion, [defaultTemplate(occasion).key]).occasion).toBe(occasion);
  },
);
it("changes the artwork for each occasion without relying on text or paint", () => {
  for (const t of templates.filter((t) => t.family && t.occasion === "wedding")) {
    const images = templates
      .filter((item) => item.family === t.family)
      .map((item) =>
        createBoard(item)
          .layers.filter((l) => l.art)
          .map((l) => l.art)
          .join(),
      );
    expect(new Set(images).size, t.name).toBe(occasions.length);
  }
});
