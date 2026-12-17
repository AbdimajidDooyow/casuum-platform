import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/locale";
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams,
    lang = q.get("lang") || "en";
  const prefix = "/" + (isLocale(lang) ? lang : "en");
  const code = q.get("code");
  const db = await database();
  const ok = code && code.length <= 1024 && !(await db.auth.exchangeCodeForSession(code)).error;
  const path = ok ? (q.get("flow") === "reset" ? "/auth/reset" : "/events") : "/auth/recover";
  const response = NextResponse.redirect(
    new URL(prefix + path, process.env.APP_ORIGIN || "http://localhost:3000"),
  );
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
