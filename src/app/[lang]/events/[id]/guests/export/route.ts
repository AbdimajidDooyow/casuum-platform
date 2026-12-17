import { workspace } from "@/features/events/workspace";
import { csvLine, columns } from "@/features/guests/csv";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; id: string }> },
) {
  const { lang, id } = await params,
    { role, db } = await workspace(lang, id);
  if (!["owner", "inviter", "co_organizer"].includes(role))
    return new Response(null, { status: 404 });
  const encoder = new TextEncoder();
  let last = "",
    header = true;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (header) {
        controller.enqueue(encoder.encode(csvLine(columns)));
        header = false;
        return;
      }
      let q = db
        .from("guests")
        .select("id,name,permitted,contact,group_name")
        .eq("event_id", id)
        .is("revoked_at", null)
        .order("id")
        .limit(200);
      if (last) q = q.gt("id", last);
      const { data, error } = await q;
      if (error || !data) {
        controller.error(new Error("Export unavailable"));
        return;
      }
      controller.enqueue(
        encoder.encode(
          data.map((g) => csvLine([g.name, g.permitted, g.contact, g.group_name])).join(""),
        ),
      );
      if (data.length < 200) controller.close();
      else last = data[data.length - 1].id;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="guests.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
