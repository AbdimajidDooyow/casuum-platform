"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
export async function inviteTeam(id: string, form: FormData) {
  const details = z
    .object({
      email: z.email().max(254),
      role: z.enum(["co_organizer", "gate", "inviter"]),
      seats: z.coerce.number().int().min(0).max(100000).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!details.success || !z.uuid().safeParse(id).success) return null;
  const db = await database(),
    { email, role, seats } = details.data;
  const { data, error } = await db.rpc("create_team_invite", {
    e: id,
    address: email,
    role_key: role,
    seats: role === "inviter" ? (seats ?? 0) : 0,
  });
  return error ? null : data;
}
export async function adjustTeam(id: string, lang: string, member: string, form: FormData) {
  if (!isLocale(lang) || ![id, member].every((v) => z.uuid().safeParse(v).success)) return false;
  const seats = z.coerce.number().int().min(0).max(100000).safeParse(form.get("seats"));
  if (!seats.success) return false;
  const db = await database();
  const { error } = await db.rpc("change_allowance", {
    e: id,
    member,
    seats: seats.data,
    enabled: form.get("disable") !== "on",
  });
  if (!error) revalidatePath(`/${lang}/events/${id}/team`);
  return !error;
}
export async function joinTeam(lang: string, _prev: string, form: FormData) {
  if (!isLocale(lang)) return "invalid";
  const token = String(form.get("code") || "").trim();
  if (!/^[a-f0-9]{64}$/.test(token)) return "invalid";
  const db = await database();
  const { data, error } = await db.rpc("join_team", { token });
  if (error?.message === "guest_list_full" || error?.message === "allowance_full")
    return "capacity";
  if (error || !data) return "invalid";
  redirect(`/${lang}/events/${data}`);
}

export async function transferTeam(id: string, lang: string, member: string, form: FormData) {
  const fields = z
    .object({ target: z.uuid(), count: z.coerce.number().int().min(1).max(100000) })
    .safeParse(Object.fromEntries(form));
  if (
    !isLocale(lang) ||
    !fields.success ||
    ![id, member].every((v) => z.uuid().safeParse(v).success)
  )
    return false;
  const db = await database();
  const { error } = await db.rpc("transfer_allowance", {
    e: id,
    source_member: member,
    target_member: fields.data.target,
    seats: fields.data.count,
  });
  if (!error) revalidatePath(`/${lang}/events/${id}/team`);
  return !error;
}
