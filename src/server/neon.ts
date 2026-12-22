import "server-only";
import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzleTransaksi, type NeonDatabase } from "drizzle-orm/neon-serverless";
import WebSocket from "ws";

function urlDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur.");
  return url;
}

export function bukaDatabase() {
  return drizzle(neon(urlDatabase(), { fetchOptions: { signal: AbortSignal.timeout(15_000) } }));
}

export type PembacaDatabase = Pick<ReturnType<typeof bukaDatabase>, "select">;
export type TransaksiDatabase = Parameters<Parameters<NeonDatabase["transaction"]>[0]>[0];

export function galatPostgres(error: unknown) {
  let sebab = error;
  while (sebab && typeof sebab === "object") {
    if ("code" in sebab && typeof sebab.code === "string" && /^[0-9A-Z]{5}$/.test(sebab.code)) {
      return { kode: sebab.code, kendala: "constraint" in sebab ? sebab.constraint : undefined };
    }
    if (!(sebab instanceof Error) || sebab.cause === sebab) break;
    sebab = sebab.cause;
  }
}

export async function denganTransaksi<T>(
  jalankan: (tx: TransaksiDatabase) => Promise<T>,
  ulangKonflikUnik: readonly string[] = [],
) {
  neonConfig.webSocketConstructor = WebSocket;
  const pool = new Pool({ connectionString: urlDatabase(), connectionTimeoutMillis: 10_000 });
  try {
    const db = drizzleTransaksi(pool);
    for (let upaya = 0; ; upaya++) {
      try {
        return await db.transaction(jalankan, { isolationLevel: "serializable" });
      } catch (error) {
        const pg = galatPostgres(error);
        const bisaDiulang = pg?.kode === "40001" || pg?.kode === "40P01" ||
          (pg?.kode === "23505" && typeof pg.kendala === "string" && ulangKonflikUnik.includes(pg.kendala));
        if (!bisaDiulang || upaya >= 3) throw error;
      }
    }
  } finally {
    await pool.end();
  }
}
