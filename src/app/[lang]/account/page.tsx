import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { BookHeader, Notice } from "@/components/event-book";
import { CloseAccount } from "@/features/auth/close-account";
import { signOut } from "@/features/auth/actions";
import { copy, isLocale } from "@/i18n/locale";
import { database } from "@/lib/supabase/server";
import s from "@/components/event-book.module.css";
export default async function Account({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = copy[lang],
    db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/" + lang + "/auth/login");
  const { data: profile, error } = await db.from("profiles").select("*").eq("id", user.id).single();
  if (error || !profile) throw Error("Profile unavailable");
  async function save(form: FormData) {
    "use server";
    const client = await database();
    const name = String(form.get("name") || "").trim(),
      locale = String(form.get("locale"));
    if (!name || name.length > 120 || !isLocale(locale)) redirect("/" + lang + "/account?saved=no");
    const {
      data: { user: current },
    } = await client.auth.getUser();
    if (!current) redirect("/" + lang + "/auth/login");
    const { error } = await client
      .from("profiles")
      .update({ display_name: name, locale })
      .eq("id", current.id);
    if (error) redirect("/" + lang + "/account?saved=no");
    revalidatePath("/" + locale + "/account");
    redirect("/" + locale + "/account?saved=yes");
  }
  const notice = (await searchParams).saved;
  return (
    <>
      <BookHeader locale={lang} switchPath="account" workspace />
      <main className={s.formPage} id="content" tabIndex={-1}>
        <Link className={s.quiet} href={`/${lang}/events`}>
          {t.events}
        </Link>
        <h1 className={s.heading}>{t.account}</h1>
        {notice && (
          <Notice error={notice !== "yes"}>
            {notice === "active"
              ? lang === "so"
                ? "Marka hore kaydi munaasabadaha socda."
                : "Archive your active events before closing your account."
              : notice === "yes"
                ? t.updated
                : t.failed}
          </Notice>
        )}
        <form action={save} className={s.form}>
          <label className={s.field}>
            {t.name}
            <input required name="name" maxLength={120} defaultValue={profile.display_name} />
          </label>
          <label className={s.field}>
            {t.email}
            <input value={user.email || ""} readOnly />
          </label>
          <label className={s.field}>
            {lang === "en" ? "Language" : "Luqadda"}
            <select
              aria-label={lang === "en" ? "Language" : "Luqadda"}
              name="locale"
              defaultValue={profile.locale}
            >
              <option value="en">English</option>
              <option value="so">Af Soomaali</option>
            </select>
          </label>
          <button className={s.primary}>{t.save}</button>
        </form>
        <div className={s.formLinks}>
          <form action={signOut.bind(null, lang)}>
            <button className={s.quiet}>{t.signout}</button>
          </form>
          <Link className={s.quiet} href={`/${lang}/account/help`}>
            {lang === "en" ? "Get help" : "Caawimo"}
          </Link>
          {(await db.rpc("platform_access")).data && (
            <Link className={s.quiet} href={`/${lang}/admin`}>
              {lang === "en" ? "Administration" : "Maamulka"}
            </Link>
          )}
        </div>
        <div className={s.formLinks}>
          <CloseAccount locale={lang} />
        </div>
      </main>
    </>
  );
}
