import { connection } from "next/server";
import { bacaPengantaran } from "@/server/pengaturan-toko";

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await bacaPengantaran(), { headers });
  } catch {
    return Response.json({ pesan: "Pengaturan toko belum bisa dimuat. Coba lagi." }, { status: 503, headers });
  }
}
