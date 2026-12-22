import { loadEnvConfig } from "@next/env";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { hash, truncates } from "bcryptjs";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import WebSocket from "ws";
import { kueriSeed } from "./seed";

async function jalankan() {
  loadEnvConfig(process.cwd());
  const perintah = process.argv[2];
  if (perintah !== "migrate" && perintah !== "seed") {
    console.error("Gunakan npm run db:migrate atau npm run db:seed.");
    process.exitCode = 1;
    return;
  }

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("Isi DATABASE_URL di .env.local terlebih dahulu.");
    process.exitCode = 1;
    return;
  }

  try {
    neonConfig.webSocketConstructor = WebSocket;
    const pool = new Pool({ connectionString: url });
    try {
      const db = drizzle(pool);
      if (perintah === "migrate") {
        await migrate(db, { migrationsFolder: "./drizzle" });
        console.info("Migrasi Drizzle selesai.");
        return;
      }

      const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const sandi = process.env.ADMIN_PASSWORD;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !sandi || truncates(sandi)) {
        console.error("Isi ADMIN_EMAIL yang valid dan ADMIN_PASSWORD maksimal 72 byte di .env.local.");
        process.exitCode = 1;
        return;
      }
      const passwordHash = await hash(sandi, 12);
      await db.transaction(async (tx) => {
        for (const kueri of kueriSeed(tx, { email, passwordHash })) await kueri;
      });
      console.info("Seed toko, zona, admin, produk, paket, dan voucher selesai.");
    } finally {
      await pool.end();
    }
  } catch (error) {
    const sebab = error instanceof Error && error.cause ? error.cause : error;
    const kode = sebab && typeof sebab === "object" && "code" in sebab ? sebab.code : undefined;
    const detail = typeof kode === "string" && /^[0-9A-Z]{5}$/.test(kode) ? ` (SQLSTATE ${kode})` : "";
    console.error(`Operasi database gagal${detail}. Periksa koneksi Neon dan urutan migrasi sebelum seed.`);
    process.exitCode = 1;
  }
}

void jalankan();
