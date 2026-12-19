import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { database } from "@/lib/supabase/server";
import { BookHeader, Notice } from "@/components/event-book";
import { SubmitButton } from "@/components/action-dialog";
import { copy, isLocale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export default async function Help({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const so = lang === "so",
    t = copy[lang],
    db = await database();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/" + lang + "/auth/login");
  const { data, error } = await db
    .from("support_requests")
    .select("id,message,response")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);
  const notice = (await searchParams).saved;
  async function ask(f: FormData) {
    "use server";
    const client = await database();
    const { error } = await client.rpc("request_help", { body: String(f.get("message") || "") });
    redirect("/" + lang + "/account/help?saved=" + (error ? "no" : "yes"));
  }
  return (
    <>
      <BookHeader locale={lang} switchPath="account/help" workspace />
      <main id="content" tabIndex={-1} className={s.formPage}>
        <Link className={s.quiet} href={"/" + lang + "/account"}>
          {t.account}
        </Link>
        <h1 className={s.heading}>{so ? "Caawimo" : "Get help"}</h1>
        <form className={s.form} action={ask}>
          <label className={s.field}>
            {so ? "Maxaan kaa caawin karnaa?" : "What do you need help with?"}
            <textarea required name="message" maxLength={1200} />
          </label>
          <SubmitButton>{so ? "Dir" : "Send request"}</SubmitButton>
        </form>
        {(error || notice) && (
          <Notice error={!!error || notice !== "yes"}>
            {!error && notice === "yes" ? t.updated : t.failed}
          </Notice>
        )}
        {!!data?.length && (
          <h2 className={s.sectionTitle} style={{ marginTop: "2rem" }}>
            {so ? "Codsiyadaada" : "Your requests"}
          </h2>
        )}
        <ul>
          {data?.map((r) => (
            <li key={r.id} className={s.empty}>
              <strong>{r.message}</strong>
              <p>{r.response || (so ? "Jawaab sugaya" : "Awaiting a reply")}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
