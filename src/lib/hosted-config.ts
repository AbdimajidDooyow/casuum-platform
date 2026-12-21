export function validateHostedConfig(env: Readonly<Record<string, string | undefined>>) {
  if (
    !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(env.APP_ORIGIN ?? "") ||
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(env.NEXT_PUBLIC_SUPABASE_URL ?? "") ||
    !/^sb_publishable_[\w-]+$/.test(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "") ||
    !/^sb_secret_[\w-]+$/.test(env.SUPABASE_SECRET_KEY ?? "") ||
    Object.entries(env).some(
      ([key, value]) => key.startsWith("NEXT_PUBLIC_") && value?.includes(env.SUPABASE_SECRET_KEY!),
    )
  ) {
    throw new Error(
      "Invalid production origin or Supabase environment. Check the deployment guide.",
    );
  }
}
