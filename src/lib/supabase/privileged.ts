import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
export function privileged() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Server credentials unavailable");
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
