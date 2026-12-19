import "@fontsource-variable/manrope";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
const note = localFont({
  src: "../fonts/caveat.woff2",
  weight: "600",
  variable: "--font-note",
  preload: false,
  display: "swap",
});
export const metadata = { icons: { icon: "/casuum-invite.svg" } };
export default async function LanguageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <div lang={lang} className={s.book + " " + note.variable}>
      {children}
    </div>
  );
}
