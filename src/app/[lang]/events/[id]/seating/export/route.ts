import { workspace } from "@/features/events/workspace";
import { csvLine } from "@/features/guests/csv";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; id: string }> },
) {
  const { id, lang } = await params,
    { db, role, event } = await workspace(lang, id);
  if (!event.seating || !["owner", "co_organizer"].includes(role))
    return new Response(null, { status: 404 });
  const term = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 150);
  let offset = 0;
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(c) {
        c.enqueue(encoder.encode(csvLine(["Guest", "Seats", "Table"])));
      },
      async pull(c) {
        const { data, error } = await db.rpc("seating_list", { e: id, term, page_start: offset });
        if (error || !data) {
          c.error(Error("Export unavailable"));
          return;
        }
        c.enqueue(
          encoder.encode(
            data
              .slice(0, 50)
              .map((g) => csvLine([g.guest_name, g.places, g.table_name || ""]))
              .join(""),
          ),
        );
        offset += 50;
        if (data.length <= 50) c.close();
      },
    }),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="seating.csv"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
