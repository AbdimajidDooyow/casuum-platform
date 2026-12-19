"use server";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { findTemplate } from "./catalog";

import { settings } from "./document";
export async function saveInvitation(
  id: string,
  key: string,
  design: unknown,
  publish: boolean,
  expected: number,
) {
  const value = settings.safeParse(design);
  if (
    !value.success ||
    !z.int().nonnegative().safeParse(expected).success ||
    !z.uuid().safeParse(id).success ||
    typeof publish !== "boolean" ||
    !findTemplate(key)
  )
    return null;
  const db = await database();
  // A photo removed from the canvas must not remain downloadable by a guest.
  if (
    value.data.board &&
    !value.data.board.layers.some((l) => l.kind === "photo" && l.slot === undefined)
  )
    delete value.data.asset;
  if (publish && value.data.board && !value.data.board.layers.length) return null;
  const result = await db.rpc("save_studio", {
    e: id,
    template: key,
    expected,
    settings: value.data,
    publish,
  });
  return result.error ? null : result.data;
}
