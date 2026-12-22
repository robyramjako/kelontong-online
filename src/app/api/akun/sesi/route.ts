import { ambilPembeli } from "@/server/akun-pembeli";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
  try {
    const akun = await ambilPembeli();
    return Response.json(akun ? { nama: akun.profil.nama } : null, { headers });
  } catch {
    return Response.json({ pesan: "Sesi belum bisa diperiksa. Coba lagi nanti." }, { status: 503, headers });
  }
}
