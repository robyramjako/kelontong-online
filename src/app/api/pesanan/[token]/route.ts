import { batasiApi } from "@/server/batas-laju";
import { bacaJson } from "@/server/baca-json";
import { bolehMutasiDariAsal } from "@/server/asal-permintaan";
import { ambilPembeli } from "@/server/akun-pembeli";
import { objek } from "@/server/checkout";
import { barangBeliLagi, periksaUnggahBukti, statusPesanan, ubahPesanan, ubahPesananAdmin } from "@/server/penyimpanan-pesanan";

import { bacaBuktiTransfer } from "@/server/validasi-bukti-transfer";
import { punyaSesiAdmin } from "@/server/sesi-admin";

const tanpaCache = { "Cache-Control": "private, no-store" };
const tidakDitemukan = "Pesanan tidak ditemukan. Periksa kembali tautannya.";

function balas(data: unknown, status = 200) {
  return Response.json(data, { status, headers: tanpaCache });
}

export async function GET(request: Request, { params }: RouteContext<"/api/pesanan/[token]">) {
  const ditolak = await batasiApi(request, "status");
  if (ditolak) return ditolak;
  try {
    const { token } = await params;
    const pesanan = await statusPesanan(token, (await ambilPembeli())?.firebaseUid);
    return pesanan ? balas({ pesanan }) : balas({ pesan: tidakDitemukan }, 404);
  } catch {
    console.error("Status pesanan gagal dibaca.");
    return balas({ pesan: "Status pesanan belum bisa dimuat. Coba lagi." }, 500);
  }
}

export async function POST(request: Request, { params }: RouteContext<"/api/pesanan/[token]">) {
  if (!bolehMutasiDariAsal(request)) return balas({ pesan: "Asal permintaan tidak diizinkan." }, 403);
  try {
    const { token } = await params;
    const firebaseUid = (await ambilPembeli())?.firebaseUid;
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const akses = await periksaUnggahBukti(token, firebaseUid);
      if (akses.status === 404) return balas({ pesan: tidakDitemukan }, 404);
      if (akses.status === 429) {
        return Response.json({ pesan: akses.pesan }, { status: 429, headers: { ...tanpaCache, "Retry-After": "60" } });
      }
      if (akses.status !== 200) return balas({ pesan: akses.pesan }, akses.status);
      const unggahan = await bacaBuktiTransfer(request);
      if ("status" in unggahan) return balas({ pesan: unggahan.pesan }, unggahan.status);
      const hasil = await ubahPesanan(token, { aksi: "bukti", bukti: unggahan.bukti }, firebaseUid);
      return hasil.status === 404 ? balas({ pesan: tidakDitemukan }, 404) : balas(hasil, hasil.status);
    }
    const { aksi } = objek(await bacaJson(request));
    if (aksi === "beli-lagi") {
      const barang = await barangBeliLagi(token, firebaseUid);
      return barang ? balas({ barang }) : balas({ pesan: tidakDitemukan }, 404);
    }
    if (aksi !== "batal" && aksi !== "bayar") return balas({ pesan: "Pilih tindakan pesanan yang valid." }, 400);
    const hasil = await ubahPesanan(token, { aksi }, firebaseUid);
    return hasil.status === 404 ? balas({ pesan: tidakDitemukan }, 404) : balas(hasil, hasil.status);
  } catch {
    console.error("Tindakan pesanan gagal.");
    return balas({ pesan: "Perubahan belum bisa disimpan. Coba lagi." }, 500);
  }
}

export async function PATCH(request: Request, { params }: RouteContext<"/api/pesanan/[token]">) {
  if (!await punyaSesiAdmin()) return balas({ pesan: "Masuk sebagai admin untuk mengubah pesanan." }, 401);
  if (!bolehMutasiDariAsal(request)) return balas({ pesan: "Asal permintaan tidak diizinkan." }, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return balas({ pesan: "Format perubahan pesanan tidak valid." }, 415);
  }
  try {
    const { token } = await params;
    const hasil = await ubahPesananAdmin(token, await bacaJson(request));
    return balas({ pesan: hasil.pesan }, hasil.status);
  } catch {
    console.error("Perubahan admin gagal.");
    return balas({ pesan: "Perubahan belum bisa disimpan. Coba lagi." }, 500);
  }
}
