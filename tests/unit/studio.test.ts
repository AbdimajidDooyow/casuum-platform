import { it, expect } from "vitest";
import { templates, readDesign } from "../../src/features/invitations/catalog";
import { createBoard } from "../../src/features/invitations/compositions";
import { settings, boardSchema, type Layer } from "../../src/features/invitations/document";
import { snap, transform, contrast, bounds } from "../../src/features/invitations/geometry";
import { fit } from "../../src/features/invitations/fit";

it("round-trips every composition, leaving published legacy designs unconverted", () => {
  for (const t of templates) {
    const board = createBoard(t);
    expect(settings.parse({ board })).toEqual({ board });
    expect(readDesign(JSON.parse(JSON.stringify({ board }))).board).toEqual(board);
    for (const field of ["title", "date", "message", "venue"])
      expect(board.layers.some((l) => l.field === field)).toBe(true);
  }
  expect(readDesign({ headline: "Before" }).board).toBeUndefined();
});
it("rejects arbitrary URLs, unknown versions, duplicate IDs and unbounded transforms", () => {
  const board = createBoard(templates[0]);
  for (const override of [
    { version: 3 },
    { paper: "url(https://example.org)" },
    { layers: Array(81).fill(board.layers[0]) },
    { layers: [board.layers[0], board.layers[0]] },
    { layers: [{ ...board.layers[0], x: Infinity }] },
    { url: "outside" },
  ]) {
    expect(boardSchema.safeParse({ ...board, ...override }).success).toBe(false);
  }
  expect(settings.safeParse({ gallery: ["../../outside.webp"] }).success).toBe(false);
});
const a: Layer = { id: "a", kind: "text", x: 10, y: 30, w: 100, h: 100, color: "#141414" };
it("rotates and resizes around the selection and snaps to equal spacing", () => {
  const b = { ...a, id: "b", x: 410 };
  const box = bounds([a, b]);
  expect(transform(a, box, "rotate", 0, 0, 180).x).toBeCloseTo(b.x);
  expect(transform(b, box, "resize", -250, 0, 0).x).toBe(210);
  const result = snap({ ...a, x: 208 }, [a, b], 6);
  expect(result.dx).toBe(2);
  expect(result.guides[0].gap).toBe(100);
  expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
});
it("fits long words and multiple paragraphs without truncating the message", () => {
  const value = "Muqdisho".repeat(25) + "\nWelcome home";
  const { lines, step } = fit(a, value);
  expect(lines.join("").replaceAll(" ", "")).toBe(value.replace(/\s/g, ""));
  expect(lines.length * step).toBeLessThanOrEqual(a.h);
});
