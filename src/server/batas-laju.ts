import "server-only";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { eq, lt, or, sql } from "drizzle-orm";
import { rateLimits } from "@/db/schema";
import { bukaDatabase } from "./neon";

type Header = Pick<Headers, "get">;

export function sumberPermintaan(header: Header) {
  const ip = (process.env.VERCEL === "1" ? header.get("x-vercel-forwarded-for")
    : process.env.KELONTONG_TRUSTED_PROXY === "1" ? header.get("x-real-ip") : null)?.trim();
  return ip && isIP(ip) ? ip.toLowerCase() : "langsung";
}

function kunci(nilai: string) {
  return "laju:" + createHash("sha256").update(nilai).digest("hex");
}

// Satu UPSERT dengan pemeriksaan batas di PostgreSQL, lintas instans.
export async function batasi(nilai: string, batas: number, durasiMs: number) {
  const baru = sql`${rateLimits.windowStartedAt} <= now() - ${durasiMs} * interval '1 millisecond'`;
  const [izin] = await bukaDatabase().insert(rateLimits).values({ key: kunci(nilai), count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${baru} then 1 else ${rateLimits.count} + 1 end`,
        windowStartedAt: sql`case when ${baru} then now() else ${rateLimits.windowStartedAt} end`,
      },
      setWhere: or(baru, lt(rateLimits.count, batas)),
    }).returning({ count: rateLimits.count });
  return Boolean(izin);
}

export async function hapusUpaya(nilai: string) {
  await bukaDatabase().delete(rateLimits).where(eq(rateLimits.key, kunci(nilai)));
}

// Per IP per menit. Daftar dan detail produk berbagi kuota katalog.
const batasApi = {
  produk: 120,
  keranjang: 120,
  ringkasan: 60,
  toko: 60,
  status: 60,
  riwayat: 30,
};

export async function batasiApi(request: Request, jenis: keyof typeof batasApi) {
  const kunciApi = jenis + ":ip:" + sumberPermintaan(request.headers);
  let status: 429 | 503;
  try {
    if (await batasi(kunciApi, batasApi[jenis], 60_000)) return null;
    status = 429;
  } catch {
    status = 503;
  }
  const pesan = status === 429
    ? "Terlalu banyak permintaan. Tunggu satu menit lalu coba lagi."
    : "Layanan belum tersedia. Coba lagi nanti.";
  const data = jenis === "ringkasan" ? { galat: { umum: pesan } }
    : jenis === "produk" || jenis === "keranjang" ? { message: pesan } : { pesan };
  return Response.json(data, {
    status,
    headers: { "Retry-After": "60", "Cache-Control": "private, no-store" },
  });
}
