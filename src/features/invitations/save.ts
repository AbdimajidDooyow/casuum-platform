"use server";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { findTemplate } from "./catalog";

const settings = z
  .object({
    headline: z.string().max(150).optional(),
    message: z.string().max(360).optional(),
    accent: z
      .string()
      .regex(/^#[a-f0-9]{6}$/i)
      .optional(),
    font: z.enum(["classic", "editorial", "sans"]).optional(),
    showVenue: z.boolean().optional(),
    asset: z.string().max(500).optional(),
  })
  .strict();
export async function saveInvitation(id: string, key: string, design: unknown, publish: boolean) {
  const value = settings.safeParse(design);
  if (
    !value.success ||
    !z.uuid().safeParse(id).success ||
    typeof publish !== "boolean" ||
    !findTemplate(key)
  )
    return false;
  const db = await database();
  const result = await db.rpc("save_edition", {
    e: id,
    template: key,
    version: 1,
    settings: value.data,
    publish,
  });
  return !result.error;
}
