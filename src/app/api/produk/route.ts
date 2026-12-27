import { batasiApi } from "@/server/batas-laju";
import type { NextRequest } from "next/server";
import { daftarProduk } from "@/server/produk";

const headers = { "Cache-Control": "no-store" };
const galat = { message: "Daftar barang belum bisa dimuat. Coba lagi." };

export async function GET(request: NextRequest) {
  const ditolak = await batasiApi(request, "produk");
  if (ditolak) return ditolak;
  const parameter = request.nextUrl.searchParams;
  if (process.env.NODE_ENV === "development" && parameter.get("demo") === "galat") {
    return Response.json(galat, { status: 503, headers });
  }

  try {
    const barang = await daftarProduk(
      parameter.get("q") ?? "", parameter.get("kategori") ?? "", parameter.get("sertakanPaket") === "1",
    );
    return Response.json(barang, { headers });
  } catch {
    console.error("Gagal membaca katalog dari Neon.");
    return Response.json(galat, { status: 503, headers });
  }
}
