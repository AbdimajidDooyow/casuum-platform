import { getReport, metricNames, reportDays, reportText } from "@/features/reports/report";
import { csvLine } from "@/features/guests/csv";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; id: string }> },
) {
  const p = await params,
    { stats, details, lang } = await getReport(p.lang, p.id);
  const labels = metricNames[lang],
    t = reportText[lang];
  const rows = [
    ...Object.entries(stats).map(([key, value]) => [labels[key as keyof typeof stats], value]),
    [],
    [t.inviter, labels.invited, labels.confirmed, labels.admitted],
    ...details.inviters.map((row) => [
      row.name || t.organizer,
      row.invited,
      row.confirmed,
      row.admitted,
    ]),
    [],
    [t.date, t.accepted, t.declined, t.arrived, t.corrected],
    ...reportDays(details).map((row) => [
      row.day,
      row.accepted,
      row.declined,
      row.arrivals,
      row.corrected,
    ]),
  ];
  return new Response(rows.map(csvLine).join(""), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="event-report.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
