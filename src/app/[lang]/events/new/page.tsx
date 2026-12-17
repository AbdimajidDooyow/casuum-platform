import { notFound } from "next/navigation";
import { BookHeader } from "@/components/event-book";
import { EventForm } from "@/features/events/event-form";
import { isLocale } from "@/i18n/locale";
import { database } from "@/lib/supabase/server";
export default async function NewEvent({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const db = await database();
  const { data, error } = await db
    .from("packages")
    .select("guest_limit")
    .eq("id", "starter")
    .single();
  if (error || !data) throw Error("Package unavailable");
  return (
    <>
      <BookHeader locale={lang} switchPath="events/new" workspace />
      <EventForm locale={lang} max={data.guest_limit} />
    </>
  );
}
