import { InvitationStack } from "@/components/invitation-stack";
import { notFound } from "next/navigation";
import { BookHeader } from "@/components/event-book";
import { AuthForm, type AuthMode } from "@/features/auth/auth-form";
import { isLocale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export const metadata = { title: "Casuum · Account", robots: { index: false, follow: false } };
export default async function AuthPage({
  params,
}: {
  params: Promise<{ lang: string; mode: string }>;
}) {
  const { lang, mode } = await params;
  if (!isLocale(lang) || !["login", "register", "recover", "reset"].includes(mode)) notFound();
  return (
    <>
      <BookHeader locale={lang} switchPath={"auth/" + mode} />
      <main className={s.auth} id="content" tabIndex={-1}>
        <div className={s.cover}>
          <InvitationStack locale={lang} />
          <span aria-hidden="true">{lang === "so" ? "Isku kaalaya!" : "See you there!"}</span>
        </div>
        <AuthForm
          mode={mode as AuthMode}
          locale={lang}
          teamEmailOnly={
            process.env.VERCEL_ENV === "production" && process.env.CASUUM_CUSTOM_SMTP !== "1"
          }
          localInbox={
            process.env.NODE_ENV === "development" &&
            process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:57421"
          }
        />
      </main>
    </>
  );
}
