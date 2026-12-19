import { privileged } from "@/lib/supabase/privileged";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const missing = () => new Response(null, { status: 404, headers });
  const length = request.headers.get("content-length");
  if (length !== null && length !== "64") return missing();
  const reader = request.body?.getReader();
  if (!reader) return missing();
  const bytes = new Uint8Array(64);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return missing();
      }
      bytes.set(value, size);
      size += value.length;
    }
  } catch {
    return missing();
  } finally {
    reader.releaseLock();
  }
  const token = new TextDecoder().decode(bytes.subarray(0, size));
  if (!/^[a-f0-9]{64}$/.test(token)) return missing();
  const admin = privileged();
  const slot = new URL(request.url).searchParams.get("slot");
  if (slot !== null && !/^[0-5]$/.test(slot)) return missing();
  const { data: path, error } =
    slot === null
      ? await admin.rpc("invitation_photo", { token })
      : await admin.rpc("gallery_photo", { token, slot: Number(slot) });
  if (error || !path) return missing();
  const photo = await admin.storage.from("invitation-assets").download(path);
  if (!photo.data || photo.error) return missing();
  return new Response(photo.data, {
    headers: {
      ...headers,
      "Content-Type":
        photo.data.type === "image/png"
          ? "image/png"
          : photo.data.type === "image/jpeg"
            ? "image/jpeg"
            : "image/webp",
    },
  });
}
