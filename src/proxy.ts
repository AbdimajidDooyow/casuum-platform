import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          for (const { name, value } of values) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of values) response.cookies.set(name, value, options);
        },
      },
    },
  );
  const {
    data: { user },
  } = await db.auth.getUser();
  const [, locale, section] = request.nextUrl.pathname.split("/");
  if (!user && ["events", "account", "admin"].includes(section)) {
    const target = NextResponse.redirect(new URL("/" + locale + "/auth/login", request.url));
    for (const cookie of response.cookies.getAll()) target.cookies.set(cookie);
    target.headers.set("Cache-Control", "private, no-store");
    return target;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: [
    "/en/events/:path*",
    "/so/events/:path*",
    "/en/account/:path*",
    "/so/account/:path*",
    "/en/admin/:path*",
    "/so/admin/:path*",
  ],
};
