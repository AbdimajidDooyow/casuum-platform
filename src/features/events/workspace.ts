import { notFound, redirect } from "next/navigation";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
import { z } from "zod";
export async function workspace(lang: string, id: string) {
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/" + lang + "/auth/login");
  const [record, access] = await Promise.all([
    db.from("events").select("*").eq("id", id).maybeSingle(),
    db.rpc("event_role", { e: id }),
  ]);
  if (record.error || access.error) throw Error("Event unavailable");
  if (!record.data || !access.data) notFound();
  return { db, event: record.data, role: access.data, user, lang };
}
