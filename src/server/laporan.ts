import "server-only";
import { and, count, eq, gte, lt, sql, sum } from "drizzle-orm";
import { orderItems, orders } from "@/db/schema";
import { bukaDatabase } from "./neon";

const sehari = 86_400_000;
const zonaLaporan = "Asia/Jakarta";
const formatTanggal = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zonaLaporan, year: "numeric", month: "2-digit", day: "2-digit",
});

function tanggalValid(tanggal: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(tanggal) || tanggal.startsWith("0000-")) return false;
  const waktu = new Date(tanggal + "T00:00:00Z");
  return Number.isFinite(waktu.getTime()) && waktu.toISOString().slice(0, 10) === tanggal;
}

export function rentangLaporan(dari?: string, sampai?: string) {
  if (dari === undefined && sampai === undefined) {
    const sekarang = Date.now();
    return { dari: formatTanggal.format(sekarang - 6 * sehari), sampai: formatTanggal.format(sekarang), galat: undefined };
  }
  const awal = dari ?? "";
  const akhir = sampai ?? "";
  const galat = !tanggalValid(awal) || !tanggalValid(akhir)
    ? "Isi tanggal dari dan sampai dengan tanggal yang valid."
    : akhir < awal ? "Tanggal sampai harus sama dengan atau setelah tanggal dari." : undefined;
  return { dari: awal, sampai: akhir, galat };
}

export async function hitungLaporan(dari: string, sampai: string) {
  const db = bukaDatabase();
  // Rentang setengah terbuka mencakup seluruh tanggal akhir dengan tetap memfilter kolom completed_at langsung.
  const mulai = sql`${dari}::date::timestamp at time zone ${zonaLaporan}`;
  const akhir = sql`(${sampai}::date + 1)::timestamp at time zone ${zonaLaporan}`;
  const selesai = db.$with("pesanan_selesai").as(
    db.select({ id: orders.id, total: orders.total, selesaiPada: orders.completedAt })
      .from(orders)
      .where(and(eq(orders.status, "selesai"), gte(orders.completedAt, mulai), lt(orders.completedAt, akhir))),
  );
  const ringkasan = db.$with("ringkasan_penjualan").as(
    db.select({
      total: sql<number>`coalesce(sum(${selesai.total}), 0)`.mapWith(Number).as("total_penjualan"),
      jumlah: count().as("jumlah_pesanan"),
    }).from(selesai),
  );
  const identitas = sql<string>`coalesce(${orderItems.bundleId}::text, ${orderItems.productId}::text, ${orderItems.name})`;
  const paket = sql<boolean>`${orderItems.bundleId} is not null`;
  const barang = db.$with("penjualan_barang").as(
    db.select({
      id: identitas.as("identitas_barang"),
      paket: paket.as("adalah_paket"),
      nama: sql<string>`(array_agg(${orderItems.name} order by ${selesai.selesaiPada} desc, ${orderItems.id} desc))[1]`.as("nama_snapshot"),
      satuan: orderItems.unit,
      qty: sum(orderItems.qty).mapWith(Number).as("jumlah_terjual"),
      nilai: sum(orderItems.lineTotal).mapWith(Number).as("nilai_barang"),
    })
      .from(orderItems)
      .innerJoin(selesai, eq(orderItems.orderId, selesai.id))
      .groupBy(identitas, paket, orderItems.unit),
  );

  // Ringkasan dan rincian memakai cakupan pesanan yang sama dalam satu pernyataan SQL.
  const hasil = await db.with(selesai, ringkasan, barang)
    .select({
      total: ringkasan.total, jumlah: ringkasan.jumlah,
      id: barang.id, paket: barang.paket, nama: barang.nama, satuan: barang.satuan,
      qty: barang.qty, nilai: barang.nilai,
    })
    .from(ringkasan)
    .leftJoin(barang, sql`true`);

  const baris = hasil.flatMap(({ id, paket, nama, satuan, qty, nilai }) => id === null ? [] : [{
    id: JSON.stringify([paket, id, satuan]),
    jenis: paket ? "Paket" : "Produk",
    nama, satuan, qty, nilai,
  }]);
  baris.sort((a, b) => a.nama.localeCompare(b.nama, "id-ID"));
  return { total: hasil[0].total, jumlah: hasil[0].jumlah, baris };
}
