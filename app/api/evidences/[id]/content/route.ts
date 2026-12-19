import { api } from "@/app/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/evidences/[id]/content">) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response(null, { status: 404 });

  const photo = await api.evidenceContent(id).catch(() => null);
  if (!photo) return new Response(null, { status: 502 });
  if (!photo.ok) return new Response(null, { status: photo.status });

  const contentType = photo.headers.get("content-type");
  if (contentType !== "image/jpeg" && contentType !== "image/png") {
    return new Response(null, { status: 502 });
  }
  return new Response(photo.body, {
    headers: { "Content-Type": contentType, "Cache-Control": "private, no-store" },
  });
}
