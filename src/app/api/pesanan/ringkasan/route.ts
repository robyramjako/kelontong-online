import { batasiApi } from "@/server/batas-laju";
import { bacaJson } from "@/server/baca-json";
import { calculateOrder } from "@/server/checkout";

const headers = { "Cache-Control": "no-store" };
const gagal = { galat: { umum: "Ringkasan belum bisa dihitung. Coba lagi." } };

export async function POST(request: Request) {
  const ditolak = await batasiApi(request, "ringkasan");
  if (ditolak) return ditolak;
  const body: unknown = await bacaJson(request);
  if (body === null) return Response.json(gagal, { status: 400, headers });

  try {
    const { ringkasan, galat, pengantaran, perbaruiDalam } = await calculateOrder(body);
    return Response.json({ ringkasan, galat, pengantaran, perbaruiDalam }, { headers });
  } catch {
    console.error("Gagal menghitung ringkasan pesanan dari Neon.");
    return Response.json(gagal, { status: 503, headers });
  }
}
