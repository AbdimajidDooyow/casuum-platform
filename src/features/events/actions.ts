"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
import { zonedDateTime } from "@/lib/schedule";
const eventSchema = z.object({
  title: z.string().trim().min(1).max(150),
  occasion: z.enum([
    "wedding",
    "engagement",
    "birthday",
    "graduation",
    "dinner",
    "corporate",
    "conference",
    "other",
  ]),
  date: z.string(),
  time: z.string(),
  zone: z.string().max(100),
  capacity: z.coerce.number().int().min(1).max(100000),
  venue: z.string().trim().max(300),
});
export async function saveEvent(
  lang: string,
  id: string | null,
  _prev: string,
  form: FormData,
): Promise<string> {
  if (!isLocale(lang)) return "invalid";
  const result = eventSchema.safeParse(Object.fromEntries(form));
  if (!result.success) return "invalid";
  const d = result.data,
    starts = zonedDateTime(d.date, d.time, d.zone);
  if (!starts) return "invalid";
  const db = await database();
  if (!(await db.auth.getUser()).data.user) redirect("/" + lang + "/auth/login");
  const args = {
    event_title: d.title,
    kind: d.occasion,
    starts,
    guest_limit: d.capacity,
    language_code: lang,
    location: d.venue,
    zone: d.zone,
  };
  if (id) {
    const deadlineValue = String(form.get("deadline") || "");
    const [day, clock] = deadlineValue.split("T");
    const deadline = deadlineValue ? zonedDateTime(day, clock, d.zone) : null;
    if (deadlineValue && !deadline) return "invalid";
    const { error } = await db.rpc("update_event", { ...args, e: id, deadline: deadline! });
    if (error) return "limit";
  } else {
    const { data, error } = await db.rpc("create_event", args);
    if (error || !data) return "limit";
    id = data;
  }
  revalidatePath("/" + lang + "/events");
  redirect("/" + lang + "/events/" + id);
}
