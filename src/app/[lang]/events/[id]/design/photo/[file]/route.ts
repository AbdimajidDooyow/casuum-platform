import { workspace } from "@/features/events/workspace";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; id: string; file: string }> },
) {
  const { lang, id, file } = await params;
  if (!/^[a-f0-9-]{36}\.webp$/.test(file)) return new Response(null, { status: 404 });
  const { db, role } = await workspace(lang, id);
  if (role !== "owner" && role !== "co_organizer") return new Response(null, { status: 404 });
  const { data, error } = await db.storage.from("invitation-assets").download(id + "/" + file);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
