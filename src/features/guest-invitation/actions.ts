"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { database } from "@/lib/supabase/server";

import { findTemplate, readDesign } from "@/features/invitations/catalog";
import { boardSchema } from "@/features/invitations/document";
const tokenFormat = /^[a-f0-9]{64}$/;
const invitation = z.object({
  title: z.string(),
  venue: z.string(),
  starts_at: z.string(),
  timezone: z.string(),
  locale: z.enum(["en", "so"]),
  guest: z.string(),
  permitted: z.number().int(),
  attending: z.number().int(),
  reply: z.enum(["pending", "accepted", "declined"]),
  requested: z.number().int(),
  deadline: z.string().nullable(),
  has_photo: z.boolean(),
  gallery_count: z.number().int().min(0).max(6),
  extra_decision: z.enum(["approved", "declined"]).nullable(),
  edition: z.object({
    template: z.string(),
    version: z.literal(1),
    design: z
      .object({ board: boardSchema.optional() })
      .catchall(z.union([z.string(), z.boolean()])),
  }),
  pass: z.string().regex(tokenFormat).nullable(),
});
export async function openInvitation(token: string) {
  if (!tokenFormat.test(token)) return null;
  const db = await database();
  const { data, error } = await db.rpc("read_invitation", { token });
  if (error) throw Error("Invitation unavailable");
  const parsed = invitation.safeParse(data);
  if (!parsed.success || !findTemplate(parsed.data.edition.template)) return null;
  const design = readDesign(parsed.data.edition.design);
  const repliesClosed =
    parsed.data.deadline !== null && Date.parse(parsed.data.deadline) < Date.now();
  return { ...parsed.data, design, repliesClosed };
}
export async function respond(token: string, count: number, extra: number) {
  if (
    !tokenFormat.test(token) ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 100000 ||
    !Number.isSafeInteger(extra) ||
    extra < 0 ||
    extra > 100
  )
    return false;
  const db = await database();
  return !(await db.rpc("respond", { token, attending_count: count, extra })).error;
}
export async function issue(id: string, guest: string) {
  if (![id, guest].every((v) => z.uuid().safeParse(v).success)) return null;
  const db = await database();
  const { data, error } = await db.rpc("issue_invitation", { e: id, g: guest });
  if (!error) refreshGuestList(id);
  return error ? null : data;
}
export async function revokeLink(id: string, guest: string) {
  if (![id, guest].every((v) => z.uuid().safeParse(v).success)) return false;
  const db = await database();
  const { error } = await db.rpc("revoke_invitation_link", { e: id, g: guest });
  if (!error) refreshGuestList(id);
  return !error;
}

function refreshGuestList(id: string) {
  for (const lang of ["en", "so"]) revalidatePath(`/${lang}/events/${id}/guests`);
}

export async function recordOpen(token: string) {
  if (!tokenFormat.test(token)) return;
  const db = await database();
  await db.rpc("record_invitation_open", { token });
}
