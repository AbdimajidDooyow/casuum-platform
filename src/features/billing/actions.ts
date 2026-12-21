"use server";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { workspace } from "@/features/events/workspace";
import { localBillingEnabled, outcomes, simulator } from "./provider";

const errors: Record<string, string> = {
  stale_package: "stale",
  payment_pending: "pending",
  please_wait: "wait",
  already_entitled: "stale",
  invalid_reference: "reference",
};
export async function checkout(lang: string, id: string, requestId: string, form: FormData) {
  if (!localBillingEnabled()) notFound();
  const { db, user, role } = await workspace(lang, id);
  if (role !== "owner") notFound();
  const base = "/" + lang + "/events/" + id;
  function fail(reason: string): never {
    redirect(base + "/billing?issue=" + (Object.hasOwn(errors, reason) ? errors[reason] : "retry"));
  }
  const method = form.get("method");
  if (method === "resume" || method === "simulate") {
    if (form.get("reference")) return fail("invalid_reference");
    const outcome = outcomes.safeParse(form.get("outcome"));
    if (!outcome.success || !z.uuid().safeParse(requestId).success) notFound();
    const provider = simulator(outcome.data);
    let packageId: string, revision: number;
    if (method === "resume") {
      const { data } = await db
        .from("payments")
        .select("package_id,package_revision")
        .eq("event_id", id)
        .eq("request_id", requestId)
        .eq("provider", "simulated")
        .single();
      if (!data) notFound();
      packageId = data.package_id;
      revision = data.package_revision;
    } else {
      const quote = readQuote(form);
      if (!quote) return fail("stale_package");
      packageId = quote.id;
      revision = quote.revision;
    }
    const result = await provider[method === "resume" ? "refresh" : "start"]({
      eventId: id,
      ownerId: user.id,
      requestId,
      packageId,
      revision,
    });
    if ("error" in result) fail(result.error);
  } else if (method === "withdraw") {
    const { error } = await db.rpc("withdraw_receipt", { e: id, payment: requestId });
    if (error) fail(error.message);
  } else if (method === "manual") {
    const quote = readQuote(form);
    if (!quote) return fail("stale_package");
    const reference = String(form.get("reference") ?? "").trim();
    const { error } = await db.rpc("submit_payment", {
      e: id,
      package_key: quote.id,
      quote: quote.revision,
      receipt: reference,
    });
    if (error) fail(error.code === "23505" ? "invalid_reference" : error.message);
  } else notFound();
  revalidatePath(base, "page");
  revalidatePath(base + "/billing");
  redirect(base + "/billing?recent=1");
}

function readQuote(form: FormData) {
  const match = /^([a-z0-9-]{1,60}):([1-9]\d{0,9})$/.exec(String(form.get("package")));
  return match ? { id: match[1], revision: Number(match[2]) } : null;
}
