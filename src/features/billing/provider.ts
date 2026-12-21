import "server-only";
import { z } from "zod";
import { privileged } from "@/lib/supabase/privileged";
import { simulationAllowed } from "./terms";

export const outcomes = z.enum(["successful", "failed", "canceled", "pending"]);
export type Outcome = z.infer<typeof outcomes>;
export type Checkout = {
  eventId: string;
  ownerId: string;
  packageId: string;
  revision: number;
  requestId: string;
};
export type PaymentResult = { status: Outcome } | { error: string };

// An adapter owns provider-specific validation, confirmation and persistence. Only
// the adapter may invoke a privileged RPC. No generic "mark paid" client action.
export interface PaymentProvider {
  start(checkout: Checkout): Promise<PaymentResult>;
  refresh(checkout: Checkout): Promise<PaymentResult>;
}

export function localBillingEnabled() {
  return simulationAllowed(process.env.NODE_ENV, process.env.NEXT_PUBLIC_SUPABASE_URL);
}
export function simulator(scenario: Outcome): PaymentProvider {
  async function run(checkout: Checkout): Promise<PaymentResult> {
    if (!localBillingEnabled()) return { error: "unavailable" };
    const { data, error } = await privileged().rpc("simulate_payment", {
      buyer: checkout.ownerId,
      e: checkout.eventId,
      package_key: checkout.packageId,
      quote: checkout.revision,
      request_key: checkout.requestId,
      outcome: scenario,
    });
    const result = outcomes.safeParse(data);
    return result.success ? { status: result.data } : { error: error?.message ?? "unavailable" };
  }
  return { start: run, refresh: run };
}
