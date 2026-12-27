import { batasiApi } from "@/server/batas-laju";
import { cariProduk } from "@/server/produk";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request, context: RouteContext<"/api/produk/[id]">) {
  const ditolak = await batasiApi(request, "produk");
  if (ditolak) return ditolak;
  const { id } = await context.params;

  try {
    const barang = await cariProduk(id);
    if (!barang) {
      return Response.json({ message: "Barang tidak ditemukan. Coba pilih barang lain." }, { status: 404, headers });
    }
    return Response.json(barang, { headers });
  } catch {
    console.error("Gagal membaca detail barang dari Neon.");
    return Response.json({ message: "Detail barang belum bisa dimuat. Coba lagi." }, { status: 503, headers });
  }
}
