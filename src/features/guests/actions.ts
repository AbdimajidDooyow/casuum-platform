"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
import { guestFields, parseGuestCsv } from "./csv";
export async function manageGuests(id: string, lang: string, form: FormData) {
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) return false;
  const db = await database(),
    op = form.get("operation"),
    g = String(form.get("guest") || "");
  let ok = false;
  if (op === "import") {
    const rows = parseGuestCsv(String(form.get("csv") || ""));
    if (!rows) return false;
    ok = !(await db.rpc("import_guests", { e: id, entries: rows })).error;
  } else if ((op === "approve" || op === "decline") && z.uuid().safeParse(g).success) {
    const count = z.coerce.number().int().min(1).max(100).safeParse(form.get("expected"));
    if (!count.success) return false;
    ok = !(
      await db.rpc("review_extra_request", {
        e: id,
        g,
        approve: op === "approve",
        expected_count: count.data,
      })
    ).error;
  } else if (op === "remove" && z.uuid().safeParse(g).success) {
    ok = !(await db.rpc("revoke_guest", { e: id, g })).error;
  } else {
    const r = guestFields.safeParse(Object.fromEntries(form));
    if (!r.success) return false;
    const v = r.data;
    if (op === "add") ok = !(await db.rpc("import_guests", { e: id, entries: [v] })).error;
    if (op === "edit" && z.uuid().safeParse(g).success)
      ok = !(
        await db.rpc("edit_guest", {
          e: id,
          g,
          guest_name: v.name,
          seats: v.seats,
          contact_detail: v.contact,
          group_label: v.group_name,
        })
      ).error;
  }
  if (ok) revalidatePath(`/${lang}/events/${id}/guests`);
  return ok;
}
