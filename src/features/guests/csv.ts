import { z } from "zod";
export const guestFields = z.object({
  name: z.string().trim().min(1).max(150),
  contact: z.string().trim().max(180),
  group_name: z.string().trim().max(100),
  seats: z.coerce.number().int().min(1).max(100000),
});
export type GuestEntry = z.infer<typeof guestFields>;
export const columns = ["name", "seats", "contact", "group_name"];
export function parseGuestCsv(input: string): GuestEntry[] | null {
  if (input.length > 100000) return null;
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false,
    closed = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
    closed = false;
  };
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c !== '"') {
        cell += c;
        continue;
      }
      if (input[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
      continue;
    }
    if (c === ",") {
      endCell();
      continue;
    }
    if (c === "\r" || c === "\n") {
      if (c === "\r" && input[i + 1] === "\n") i++;
      endCell();
      rows.push(row);
      row = [];
      if (rows.length > 101) return null;
      continue;
    }
    if (closed) return null;
    if (c === '"') {
      if (cell.length) return null;
      quoted = true;
    } else cell += c;
  }
  if (quoted) return null;
  if (cell || row.length || closed) {
    endCell();
    rows.push(row);
  }
  const header = rows.shift()?.map((x) => x.trim().replace(/^\uFEFF/, ""));
  if (
    !header ||
    header.length !== 4 ||
    !columns.every((x) => header.includes(x)) ||
    !rows.length ||
    rows.length > 100
  )
    return null;
  const entries: GuestEntry[] = [];
  const seen = new Set<string>();
  for (const cells of rows) {
    if (cells.length !== 4) return null;
    const parsed = guestFields.safeParse(Object.fromEntries(header.map((k, i) => [k, cells[i]])));
    if (!parsed.success) return null;
    const key = JSON.stringify([parsed.data.name.toLowerCase(), parsed.data.contact.toLowerCase()]);
    if (seen.has(key)) return null;
    seen.add(key);
    entries.push(parsed.data);
  }
  return entries;
}
export function csvLine(values: (string | number)[]) {
  return (
    values
      .map((v) => {
        const raw = String(v);
        const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw;
        return '"' + safe.replaceAll('"', '""') + '"';
      })
      .join(",") + "\r\n"
  );
}
