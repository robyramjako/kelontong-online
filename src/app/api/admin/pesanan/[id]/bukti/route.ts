import { bukaBerkasBuktiTransfer } from "@/server/data-pesanan";
import { punyaSesiAdmin } from "@/server/sesi-admin";

const privat = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "sandbox; default-src 'none'",
  "Referrer-Policy": "no-referrer",
};
const ekstensi = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };

export async function GET(request: Request, { params }: RouteContext<"/api/admin/pesanan/[id]/bukti">) {
  if (!await punyaSesiAdmin()) return new Response(null, { status: 401, headers: privat });

  try {
    const { id } = await params;
    const buktiId = new URL(request.url).searchParams.get("bukti") ?? undefined;
    const bukti = await bukaBerkasBuktiTransfer(id, buktiId);
    if (!bukti) return new Response(null, { status: 404, headers: privat });
    return new Response(Uint8Array.from(bukti.data), {
      headers: {
        ...privat,
        "Content-Type": bukti.mime,
        "Content-Disposition": `attachment; filename="bukti-transfer.${ekstensi[bukti.mime]}"`,
      },
    });
  } catch {
    console.error("Bukti transfer gagal dibaca.");
    return new Response(null, { status: 503, headers: privat });
  }
}
