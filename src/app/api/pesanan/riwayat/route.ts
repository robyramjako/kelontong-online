import { batasiApi } from "@/server/batas-laju";
import { bolehMutasiDariAsal } from "@/server/asal-permintaan";
import { bacaJson } from "@/server/baca-json";
import { ambilPembeli } from "@/server/akun-pembeli";
import { polaToken } from "@/lib/pesanan";
import { objek } from "@/server/checkout";
import { riwayatPesanan } from "@/server/penyimpanan-pesanan";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!bolehMutasiDariAsal(request)) {
    return Response.json({ pesan: "Asal permintaan tidak diizinkan." }, { status: 403, headers });
  }
  const ditolak = await batasiApi(request, "riwayat");
  if (ditolak) return ditolak;
  const { tokens } = objek(await bacaJson(request));
  if (!Array.isArray(tokens) || tokens.length > 20 || tokens.some((token) => typeof token !== "string" || !polaToken.test(token))) {
    return Response.json({ pesan: "Daftar pesanan perangkat tidak valid." }, { status: 400, headers });
  }
  try {
    return Response.json({ pesanan: await riwayatPesanan(tokens, (await ambilPembeli())?.firebaseUid) }, { headers });
  } catch {
    console.error("Riwayat pesanan gagal dibaca.");
    return Response.json({ pesan: "Daftar pesanan belum bisa dimuat. Coba lagi." }, { status: 500, headers });
  }
}
