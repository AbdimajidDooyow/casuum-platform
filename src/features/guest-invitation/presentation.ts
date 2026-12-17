import { eventDate, type Locale } from "@/i18n/locale";

export function whatsappLink(link: string, lang: Locale) {
  const message = lang === "so" ? `Fur casuumaaddaada: ${link}` : `Open your invitation: ${link}`;
  return "https://wa.me/?text=" + encodeURIComponent(message);
}

export function invitationFile({
  title,
  guest,
  when,
  timezone,
  venue,
  message,
  paper,
  ink,
  lang,
}: {
  title: string;
  guest: string;
  when: string;
  timezone: string;
  venue: string;
  message?: string;
  paper: string;
  ink: string;
  lang: Locale;
}) {
  const escape = (value: string) =>
    value.replace(
      /[&<>"']/g,
      (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
    );
  const color = (value: string, fallback: string) =>
    /^#[a-f\d]{6}$/i.test(value) ? value : fallback;
  const date = eventDate(when, lang, timezone, { dateStyle: "long", timeStyle: "short" });
  const salutation = lang === "so" ? "Ku socota" : "Especially for";
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title>
 <style>body{margin:0;padding:1.5rem;font:1.15rem/1.5 Georgia,serif}main{box-sizing:border-box;max-width:30rem;margin:2rem auto;padding:clamp(1.5rem,8vw,4rem);text-align:center;border:4px double;color:${color(ink, "#252525")};background:${color(paper, "#ffffff")};overflow-wrap:anywhere}h1{line-height:1.1}p{white-space:pre-line}@media print{main{margin:0 auto;print-color-adjust:exact}}</style>
 <main><p>${salutation} ${escape(guest)}</p><h1>${escape(title)}</h1>${message ? "<p>" + escape(message) + "</p>" : ""}<time datetime="${escape(when)}">${escape(date)}</time>${venue ? "<p>" + escape(venue) + "</p>" : ""}</main></html>`;
}

export function replyPayload(form: FormData) {
  if (form.get("decision") === "decline") return { count: 0, extra: 0 };
  const count = form.get("count"),
    extra = form.get("extra");
  if (typeof count !== "string" || !/^\d+$/.test(count)) return null;
  const attendees = Number(count),
    requested =
      extra === "" || extra === null
        ? 0
        : typeof extra === "string" && /^\d+$/.test(extra)
          ? Number(extra)
          : NaN;
  if (
    !Number.isSafeInteger(attendees) ||
    attendees < 1 ||
    attendees > 100000 ||
    !Number.isSafeInteger(requested) ||
    requested > 100
  )
    return null;
  return { count: attendees, extra: requested };
}
