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
