import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
export async function database() {
  const jar = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          // Server Components cannot write cookies. The proxy refreshes sessions before rendering.
          try {
            for (const { name, value, options } of values) jar.set(name, value, options);
          } catch (error) {
            if (
              !(error instanceof Error) ||
              !error.message.includes("Cookies can only be modified")
            )
              throw error;
          }
        },
      },
    },
  );
}
