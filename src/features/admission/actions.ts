"use server";

import { z } from "zod";
import { database } from "@/lib/supabase/server";

const passFormat = z.string().regex(/^[a-f0-9]{64}$/);
export async function lookupGuest(id: string, query: string) {
  const search = z.string().trim().min(2).max(150).safeParse(query);
  if (!z.uuid().safeParse(id).success || !search.success) return [];
  const db = await database();
  const { data, error } = await db.rpc("gate_lookup", { e: id, query_text: search.data });
  if (error) throw Error("Lookup unavailable");
  return data;
}
export async function inspectPass(id: string, pass: string) {
  if (!z.uuid().safeParse(id).success || !passFormat.safeParse(pass).success) return null;
  const db = await database();
  const { data, error } = await db.rpc("gate_pass", { e: id, pass }).maybeSingle();
  if (error) throw Error("Pass lookup unavailable");
  return data;
}
const admission = z.object({
  guest: z.uuid().nullable(),
  pass: passFormat.nullable(),
  count: z.number().int().min(1).max(100000),
  operation: z.uuid(),
  reason: z.string().trim().min(1).max(300).optional(),
});
export async function admit(
  id: string,
  input: z.infer<typeof admission>,
): Promise<"saved" | "refused" | "uncertain"> {
  const record = admission.safeParse(input);
  if (!record.success || !z.uuid().safeParse(id).success) return "refused";
  const v = record.data,
    db = await database();
  if (Boolean(v.guest) === Boolean(v.pass) || (v.reason && !v.guest)) return "refused";
  const result = v.reason
    ? await db.rpc("correct_admission", {
        e: id,
        g: v.guest!,
        seats: v.count,
        explanation: v.reason,
        operation: v.operation,
      })
    : // The generated arguments mark both identifiers as strings, while PostgreSQL requires one null.
      await db.rpc("welcome_guest", {
        e: id,
        g: v.guest!,
        pass: v.pass!,
        seats: v.count,
        operation: v.operation,
      });
  if (!result.error) return "saved";
  if (result.status === 0 || result.status >= 500) return "uncertain";
  return "refused";
}
