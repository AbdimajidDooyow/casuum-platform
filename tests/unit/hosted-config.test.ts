import { expect, test } from "vitest";
import { validateHostedConfig } from "@/lib/hosted-config";

const hosted = {
  APP_ORIGIN: "https://casuum.example",
  NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  SUPABASE_SECRET_KEY: "sb_secret_example",
};

test("hosted builds require HTTPS, isolated Supabase Cloud keys and a bare origin", () => {
  expect(() => validateHostedConfig(hosted)).not.toThrow();
  for (const change of [
    { APP_ORIGIN: undefined },
    { APP_ORIGIN: "http://localhost:3000" },
    { APP_ORIGIN: "https://casuum.example/redirect" },
    { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:57421" },
    { NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co.evil.example" },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: hosted.SUPABASE_SECRET_KEY },
    { SUPABASE_SECRET_KEY: "" },
    { NEXT_PUBLIC_DEBUG: hosted.SUPABASE_SECRET_KEY },
  ])
    expect(() => validateHostedConfig({ ...hosted, ...change })).toThrow(/Invalid production/);
});
