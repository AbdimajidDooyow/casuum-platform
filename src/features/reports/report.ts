import { z } from "zod";
import { workspace } from "@/features/events/workspace";
import { notFound } from "next/navigation";

const report = z.object({
  stats: z.object({
    capacity: z.number(),
    allocated: z.number(),
    invited: z.number(),
    confirmed: z.number(),
    declined: z.number(),
    admitted: z.number(),
    expected: z.number(),
    remaining: z.number(),
  }),
  details: z.object({
    inviters: z.array(
      z.object({
        name: z.string(),
        inviter_id: z.string().nullable(),
        invited: z.number(),
        confirmed: z.number(),
        admitted: z.number(),
      }),
    ),
    replies: z.array(
      z.object({
        day: z.string(),
        replies: z.number(),
        accepted: z.number(),
        declined: z.number(),
      }),
    ),
    arrivals: z.array(
      z.object({
        day: z.string(),
        admitted: z.number(),
        welcomed: z.number(),
        corrected: z.number(),
      }),
    ),
  }),
});
export async function getReport(langParam: string, id: string) {
  const { db, role, event, lang } = await workspace(langParam, id);
  if (!["owner", "co_organizer"].includes(role)) notFound();
  const { data, error } = await db.rpc("event_report_snapshot", { e: id });
  if (error) throw Error("Report unavailable");
  return { ...report.parse(data), event, lang, role };
}

export const metricNames = {
  en: {
    capacity: "Guest limit",
    allocated: "Reserved or committed",
    invited: "Invited",
    confirmed: "Coming",
    declined: "Declined",
    admitted: "Welcomed",
    expected: "Still expected",
    remaining: "Unreserved places",
  },
  so: {
    capacity: "Tirada martida",
    allocated: "La qoondeeyay",
    invited: "La casuumay",
    confirmed: "Imanaya",
    declined: "Diiday",
    admitted: "Soo galay",
    expected: "La sugayo",
    remaining: "Kuraas bannaan",
  },
};
export const reportText = {
  en: {
    title: "Event report",
    date: "Date",
    inviter: "Inviter",
    organizer: "Organizing team",
    byInviter: "By inviter",
    noGuests: "No guests have been invited yet.",
    trends: "Day by day",
    accepted: "Acceptances",
    declined: "Declines",
    arrived: "Arrivals",
    corrected: "Corrections",
    noHistory: "Replies and arrivals will show here.",
    scope:
      "Invited and reply counts cover active guest groups. Welcomed includes past admissions for removed guests, with corrections applied. Still expected counts confirmed guests who haven’t arrived.",
    history:
      "Days use the event’s time zone. Older invitations contribute their last recorded reply. New reply changes and admissions are recorded as they happen.",
    download: "Download CSV",
  },
  so: {
    title: "Warbixinta munaasabadda",
    date: "Taariikh",
    inviter: "Casume",
    organizer: "Kooxda qabanqaabada",
    byInviter: "Casume kasta",
    noGuests: "Marti wali lama casuumin.",
    trends: "Maalin kasta",
    accepted: "Oggolaaday",
    declined: "Diiday",
    arrived: "Soo galay",
    corrected: "Sixitaanno",
    noHistory: "Jawaabaha iyo gelitaannadu halkan ayay ka muuqanayaan.",
    scope:
      "Tiradu waxay ka tarjumaysaa martida firfircoon. Tirada soo gashay waxaa ku jira kuwii hore loo soo dhoweeyay iyo sixitaannada.",
    history:
      "Maalmaha waxaa loo xisaabiyaa waqtiga munaasabadda. Casuumaadihii hore waxaa loo adeegsadaa jawaabtii ugu dambaysay.",
    download: "Soo dejiso CSV",
  },
};

export function reportDays({ replies, arrivals }: z.infer<typeof report>["details"]) {
  const responseDays = new Map(replies.map((row) => [row.day, row]));
  const arrivalDays = new Map(arrivals.map((row) => [row.day, row]));
  return [...new Set([...responseDays.keys(), ...arrivalDays.keys()])]
    .sort()
    .reverse()
    .map((day) => ({
      day,
      accepted: responseDays.get(day)?.accepted ?? 0,
      declined: responseDays.get(day)?.declined ?? 0,
      arrivals: arrivalDays.get(day)?.welcomed ?? 0,
      corrected: arrivalDays.get(day)?.corrected ?? 0,
    }));
}
