import { redirect } from "next/navigation";
import { ActionDialog, SubmitButton } from "@/components/action-dialog";
import { database } from "@/lib/supabase/server";
import { privileged } from "@/lib/supabase/privileged";
import type { Locale } from "@/i18n/locale";
import s from "@/components/event-book.module.css";
export function CloseAccount({ locale }: { locale: Locale }) {
  const so = locale === "so";
  async function close(form: FormData) {
    "use server";
    const client = await database();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user?.email) redirect("/" + locale + "/auth/login");
    const password = form.get("confirmation");
    if (typeof password !== "string" || password.length > 256 || !(form.get("consent") === "on"))
      redirect("/" + locale + "/account?saved=no");
    const validated = await client.auth.signInWithPassword({ email: user.email, password });
    if (validated.error || validated.data.user?.id !== user.id)
      redirect("/" + locale + "/account?saved=no");
    const { data: events, error } = await client
      .from("events")
      .select("id")
      .eq("owner_id", user.id)
      .in("state", ["draft", "published"])
      .limit(1);
    if (error || events?.length) redirect("/" + locale + "/account?saved=active");
    const admin = privileged();
    const deleted = await admin.auth.admin.deleteUser(user.id, true);
    if (deleted.error) redirect("/" + locale + "/account?saved=no");
    await admin.from("profiles").update({ display_name: "" }).eq("id", user.id);
    await client.auth.signOut({ scope: "local" });
    redirect("/" + locale + "/auth/login");
  }
  return (
    <ActionDialog label={so ? "Xir akoonka" : "Close account"} cancel={so ? "Ka noqo" : "Cancel"}>
      <p className={s.intro}>
        {so
          ? "Kaydi munaasabadaha socda ka hor intaadan xirin akoonka. Diiwaannada lacagta iyo gelitaanka waa la haynayaa."
          : "Archive active events before closing your account. Admission and financial records are retained."}
      </p>
      <form className={s.form} action={close}>
        <label className={s.field}>
          {so ? "Erayga sirta ah" : "Confirm your password"}
          <input type="password" name="confirmation" autoComplete="current-password" required />
        </label>
        <label>
          <input type="checkbox" name="consent" required />{" "}
          {so ? "Waxaan rabaa inaan xiro akoonkayga." : "I want to permanently close my account."}
        </label>
        <SubmitButton>{so ? "Xir akoonka" : "Close my account"}</SubmitButton>
      </form>
    </ActionDialog>
  );
}
