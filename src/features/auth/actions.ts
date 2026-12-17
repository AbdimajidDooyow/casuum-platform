"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
const emailSchema = z.email().max(254);
export async function authenticate(
  locale: string,
  mode: string,
  _previous: string,
  form: FormData,
): Promise<string> {
  if (!isLocale(locale)) return "invalid";
  const email = emailSchema.safeParse(form.get("email"));
  const password = form.get("password");
  if (mode !== "reset" && !email.success) return "invalid";
  if (
    mode !== "recover" &&
    (typeof password !== "string" ||
      password.length > 256 ||
      password.length < (mode === "login" ? 1 : 10))
  )
    return "invalid";
  const db = await database();
  const origin = process.env.APP_ORIGIN || "http://localhost:3000";
  const callback = new URL("/auth/confirm", origin);
  callback.searchParams.set("lang", locale);
  try {
    if (mode === "login") {
      const { error } = await db.auth.signInWithPassword({
        email: email.data!,
        password: String(password),
      });
      if (error) return "badLogin";
    } else if (mode === "register") {
      const name = z.string().trim().min(1).max(120).safeParse(form.get("name"));
      if (!name.success) return "invalid";
      const { error, data } = await db.auth.signUp({
        email: email.data!,
        password: String(password),
        options: { data: { display_name: name.data, locale }, emailRedirectTo: callback.href },
      });
      if (error) return "failed";
      if (!data.session) return "checkMail";
    } else if (mode === "recover") {
      callback.searchParams.set("flow", "reset");
      const { error } = await db.auth.resetPasswordForEmail(email.data!, {
        redirectTo: callback.href,
      });
      return error ? "failed" : "checkMail";
    } else if (mode === "reset") {
      const { data } = await db.auth.getUser();
      if (!data.user) return "invalid";
      const { error } = await db.auth.updateUser({ password: String(password) });
      if (error) return "failed";
    } else return "invalid";
  } catch {
    return "failed";
  }
  redirect("/" + locale + "/events");
}
export async function signOut(locale: string) {
  const db = await database();
  await db.auth.signOut({ scope: "local" });
  redirect("/" + (isLocale(locale) ? locale : "en") + "/auth/login");
}
