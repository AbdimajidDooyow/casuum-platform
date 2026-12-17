import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locale";
import { GuestInvitation } from "@/features/guest-invitation/guest";
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function GuestPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <GuestInvitation lang={lang} />;
}
