"use server";

import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { database } from "@/lib/supabase/server";
import { privileged } from "@/lib/supabase/privileged";
import { z } from "zod";

export async function uploadPhoto(id: string, form: FormData): Promise<string | null> {
  const file = form.get("photo");
  if (
    !z.uuid().safeParse(id).success ||
    !(file instanceof File) ||
    file.size < 1 ||
    file.size > 900_000
  )
    return null;
  const db = await database();
  const { data: allowed } = await db.rpc("reserve_photo_upload", { e: id });
  if (!allowed) return null;
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 16_000_000,
      failOn: "warning",
    });
    const meta = await input.metadata();
    if (!["png", "jpeg", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1) return null;
    const image = await input
      .rotate()
      .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const path = id + "/" + randomUUID() + ".webp";
    const { error } = await privileged()
      .storage.from("invitation-assets")
      .upload(path, image, { contentType: "image/webp", upsert: false });
    return error ? null : path;
  } catch {
    return null;
  }
}
