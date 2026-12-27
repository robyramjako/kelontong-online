import { batasiApi } from "@/server/batas-laju";
import { bacaJson } from "@/server/baca-json";
import { ringkasKeranjang } from "@/server/keranjang";
import { keRibuan } from "@/lib/produk";
import type { JumlahBarangKeranjang } from "@/lib/ringkasan-keranjang";

const headers = { "Cache-Control": "no-store" };

function idValid(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 180;
}

function formatTidakValid() {
  return Response.json({ message: "Isi keranjang tidak valid. Muat ulang dan coba lagi." }, { status: 400, headers });
}

export async function POST(request: Request) {
  const ditolak = await batasiApi(request, "keranjang");
  if (ditolak) return ditolak;
  const data: unknown = await bacaJson(request);
  if (!data || typeof data !== "object" || !("items" in data) || !Array.isArray(data.items) || data.items.length > 500) {
    return formatTidakValid();
  }
  const ubah = "ubah" in data ? data.ubah : undefined;
  if (ubah !== undefined && !idValid(ubah)) return formatTidakValid();

  const items = new Map<string, JumlahBarangKeranjang>();
  for (const item of data.items as unknown[]) {
    if (
      !item || typeof item !== "object" ||
      !("productId" in item) || !idValid(item.productId) || items.has(item.productId) ||
      !("qty" in item) || typeof item.qty !== "string" ||
      !/^\d{1,7}(?:\.\d{1,3})?$/.test(item.qty) || keRibuan(item.qty) <= 0
    ) return formatTidakValid();
    items.set(item.productId, { productId: item.productId, qty: item.qty });
  }

  try {
    const { ringkasan } = await ringkasKeranjang([...items.values()]);
    const galat = ringkasan.baris.find((item) => item.productId === ubah)?.galat;
    return Response.json(ringkasan, { status: galat ? 422 : 200, headers });
  } catch {
    console.error("Gagal memeriksa keranjang di Neon.");
    return Response.json({ message: "Keranjang belum bisa diperiksa. Coba lagi." }, { status: 503, headers });
  }
}
