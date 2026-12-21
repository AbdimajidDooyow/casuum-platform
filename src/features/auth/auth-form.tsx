"use client";
import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { copy, type Locale } from "@/i18n/locale";
import { authenticate } from "./actions";
import { Notice } from "@/components/event-book";
import s from "@/components/event-book.module.css";
export type AuthMode = "login" | "register" | "recover" | "reset";
export function AuthForm({
  locale,
  mode,
  localInbox = false,
  teamEmailOnly = false,
}: {
  locale: Locale;
  mode: AuthMode;
  localInbox?: boolean;
  teamEmailOnly?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const t = copy[locale];
  const [message, action, pending] = useActionState(authenticate.bind(null, locale, mode), "");
  const titles = { login: t.login, register: t.register, recover: t.recovery, reset: t.reset };
  const descriptions = {
    login: t.loginIntro,
    register: t.registerIntro,
    recover: t.recoveryIntro,
    reset: t.resetIntro,
  };
  const submits = { login: t.signin, register: t.signup, recover: t.recover, reset: t.update };
  const feedback = {
    invalid: t.invalid,
    badLogin: t.badLogin,
    failed: t.failed,
    checkMail: t.checkMail,
  };
  return (
    <section className={s.formWrap}>
      <h1 className={s.heading}>{titles[mode]}</h1>
      <p className={s.intro}>{descriptions[mode]}</p>
      {teamEmailOnly && (mode === "register" || mode === "recover") && (
        <p className={s.muted}>{t.previewEmail}</p>
      )}
      <form action={action} className={s.form}>
        {mode === "register" && (
          <label className={s.field}>
            {t.name}
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              name="name"
              maxLength={120}
            />
          </label>
        )}
        {mode !== "reset" && (
          <label className={s.field}>
            {t.email}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              autoComplete="email"
              autoCapitalize="none"
              name="email"
              maxLength={254}
            />
          </label>
        )}
        {mode !== "recover" && (
          <div className={s.field}>
            <div className={s.labelLine}>
              <label htmlFor="account-password">
                {mode === "reset" ? t.newPassword : t.password}
              </label>
              {mode === "login" && (
                <Link className={s.quiet} href={`/${locale}/auth/recover`}>
                  {t.forgot}
                </Link>
              )}
            </div>
            <div className={s.password}>
              <input
                id="account-password"
                type={visible ? "text" : "password"}
                name="password"
                required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "login" ? 1 : 10}
                maxLength={256}
              />
              <button
                type="button"
                aria-label={locale === "so" ? "Muuji erayga sirta ah" : "Show password"}
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {mode === "register" && <small className={s.muted}>{t.resetIntro}</small>}
          </div>
        )}
        {message in feedback && (
          <Notice error={message !== "checkMail"}>
            {feedback[message as keyof typeof feedback]}
          </Notice>
        )}
        {message === "checkMail" && mode === "register" && (
          <div>
            <p>
              {locale === "so"
                ? "Xaqiiji iimaylkaaga si aad u furto munaasabadahaaga."
                : "Confirm your email to open Your events."}
            </p>
            {localInbox && (
              <a className={s.quiet} href="http://localhost:57424" target="_blank" rel="noreferrer">
                {locale === "so" ? "Fur sanduuqa tijaabada" : "Open local inbox"}
              </a>
            )}
          </div>
        )}
        <button disabled={pending} aria-busy={pending} className={s.primary}>
          {submits[mode]}
          <ArrowRight aria-hidden="true" />
        </button>
      </form>
      <div className={s.formLinks}>
        {mode === "login" ? (
          <>
            {t.newAccount}{" "}
            <Link className={s.quiet} href={`/${locale}/auth/register`}>
              {t.signup}
            </Link>
          </>
        ) : (
          <Link className={s.quiet} href={`/${locale}/auth/login`}>
            {t.back}
          </Link>
        )}
      </div>
    </section>
  );
}
