import "server-only";
import { localBillingEnabled } from "@/features/billing/provider";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { findTemplate } from "@/features/invitations/catalog";
import { currencies, parsePrice } from "@/features/billing/price";
import { notFound } from "next/navigation";

const packageFields = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/),
  label: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(100000),
  price: z.string().max(15),
  currency: z.enum(currencies),
  revision: z.coerce.number().int().min(0),
});
export async function applyAdminChange(form: FormData) {
  const db = await database();
  if (!(await db.rpc("platform_access")).data) notFound();
  const op = form.get("op"),
    id = String(form.get("id") ?? "");
  if (op === "package") {
    const input = packageFields.safeParse(Object.fromEntries(form));
    if (!input.success) return "invalid";
    const data = input.data,
      minor = parsePrice(data.price, data.currency);
    if (minor === null || (id === "starter" ? minor !== 0 : minor === 0)) return "price";
    const { error } = await db.rpc("configure_package", {
      package_key: id,
      label: data.label,
      limit_count: data.limit,
      price_minor: minor,
      iso_currency: data.currency,
      enabled: id === "starter" || form.has("active"),
      include_import: form.has("import"),
      include_seating: form.has("seating"),
      expected_revision: data.revision,
    });
    return error?.message === "stale_package" ? "stale" : error ? "error" : "ok";
  }
  if (op === "template") {
    const enabled = form.get("enable");
    if (!findTemplate(id) || (enabled !== "yes" && enabled !== "no")) return "invalid";
    return (
      await db.rpc("set_template_available", { template: id, enabled_value: enabled === "yes" })
    ).error
      ? "error"
      : "ok";
  }
  if (!z.uuid().safeParse(id).success) return "invalid";
  switch (op) {
    case "suspend":
    case "restore":
      return (await db.rpc("admin_account_status", { subject_id: id, suspend: op === "suspend" }))
        .error
        ? "error"
        : "ok";
    case "archive":
    case "reopen":
      return (
        await db.rpc(op === "archive" ? "admin_archive_event" : "admin_restore_event", { e: id })
      ).error
        ? "error"
        : "ok";
    case "review": {
      if (!localBillingEnabled()) notFound();
      const decision = form.get("decision");
      if (decision !== "approve" && decision !== "reject") return "invalid";
      const { error } = await db.rpc("review_payment", {
        payment: id,
        approve: decision === "approve",
      });
      return error?.message === "upgrade_unavailable" ? "closed" : error ? "error" : "ok";
    }
    case "answer": {
      const answer = z.string().trim().min(1).max(1600).safeParse(form.get("answer"));
      if (!answer.success) return "invalid";
      return (await db.rpc("answer_help", { ticket: id, answer: answer.data })).error
        ? "error"
        : "ok";
    }
    default:
      return "invalid";
  }
}
