import type { Locale } from "@/i18n/locale";
import type { Tables } from "@/lib/supabase/database.types";

export function simulationAllowed(mode: string | undefined, url: string | undefined) {
  return mode === "development" && url === "http://127.0.0.1:57421";
}
export function upgrade(event: Tables<"events">, offer: Tables<"packages">) {
  return (
    offer.active &&
    offer.amount_minor > 0 &&
    (offer.guest_limit > event.entitlement_limit ||
      (offer.guest_limit === event.entitlement_limit &&
        ((offer.seating && !event.seating) || (offer.bulk_import && !event.bulk_import))))
  );
}
export function tools(terms: { seating: boolean; bulk_import: boolean }, lang: Locale) {
  const so = lang === "so";
  return [
    terms.seating && (so ? "Fadhiga" : "Seating"),
    terms.bulk_import && (so ? "Soo gelinta CSV" : "CSV guest import"),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function paymentStatus(status: string, lang: Locale) {
  const labels: Record<string, [string, string]> = {
    pending: ["Pending", "Sugaya"],
    approved: ["Approved", "La ansixiyay"],
    rejected: ["Rejected", "La diiday"],
    successful: ["Successful", "Guulaystay"],
    failed: ["Failed", "Fashilmay"],
    canceled: ["Canceled", "La joojiyay"],
  };
  return labels[status]?.[lang === "so" ? 1 : 0] ?? "—";
}
