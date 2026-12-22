import { bacaJson } from "@/server/baca-json";
import { bolehMutasiDariAsal } from "@/server/asal-permintaan";
import { ambilPembeli } from "@/server/akun-pembeli";
import { batasi, sumberPermintaan } from "@/server/batas-laju";
import { buatPesanan } from "@/server/buat-pesanan";

export async function POST(request: Request) {
  if (!bolehMutasiDariAsal(request)) return Response.json({ galat: { umum: "Asal permintaan tidak diizinkan." } }, { status: 403 });
  const body: unknown = await bacaJson(request);
  if (body === null) {
    return Response.json({ galat: { umum: "Data pesanan tidak valid. Coba lagi." } }, { status: 400 });
  }
  try {
    if (!await batasi("pesanan:ip:" + sumberPermintaan(request.headers), 10, 60_000)) {
      return Response.json({ galat: { umum: "Terlalu banyak percobaan pesanan. Tunggu satu menit lalu coba lagi." } },
        { status: 429, headers: { "Retry-After": "60", "Cache-Control": "private, no-store" } });
    }
    const { status, data } = await buatPesanan(body, await ambilPembeli());
    return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    console.error("Penyimpanan pesanan gagal.");
    return Response.json({ galat: { umum: "Pesanan belum bisa disimpan. Coba lagi." } }, { status: 503 });
  }
}
