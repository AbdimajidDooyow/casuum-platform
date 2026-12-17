import type { database } from "@/lib/supabase/server";
import { eventDate, type Locale } from "@/i18n/locale";

export type AdminView = {
  db: Awaited<ReturnType<typeof database>>;
  lang: Locale;
  start: number;
  term: string;
  openOnly: boolean;
  act: (form: FormData) => Promise<void>;
};

export const timestamp = (value: string, lang: Locale) =>
  eventDate(value, lang, "Africa/Mogadishu", { dateStyle: "medium", timeStyle: "short" });
