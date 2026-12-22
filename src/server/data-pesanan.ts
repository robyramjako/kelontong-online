import "server-only";
import { and, count, desc, eq, ilike, inArray, notInArray, or, sql, type SQL } from "drizzle-orm";
import { bundles, customers, orderItems, orders, paymentProofs, products, vouchers } from "@/db/schema";
import { selesaiDitangani, type filterPesananAdmin } from "@/lib/admin-pesanan";
import { jenisBuktiValid, polaIdPesanan, type StatusBuktiTransfer } from "@/lib/pesanan";
import { keRibuan } from "@/lib/produk";
import type { BarisPesanan, PesananTersimpan } from "./checkout";
import { bukaDatabase, type PembacaDatabase, type TransaksiDatabase } from "./neon";

const ringkasAdmin = {
  id: orders.id, orderCode: orders.orderCode, customerName: orders.customerName,
  type: orders.type, areaName: orders.areaName, createdAt: orders.createdAt,
  status: orders.status, paymentMethod: orders.paymentMethod, paymentStatus: orders.paymentStatus,
  placedOutsideHours: orders.placedOutsideHours, estimatedAt: orders.estimatedAt, total: orders.total,
};

export const batasArsipAdmin = 50;
export type BarisDashboardAdmin = Pick<typeof orders.$inferSelect, keyof typeof ringkasAdmin>;

export async function daftarPesananAdmin({ q, status }: ReturnType<typeof filterPesananAdmin>) {
  const db = bukaDatabase();
  const arsip: BarisDashboardAdmin["status"][] = ["selesai", "dibatalkan"];
  const pola = "%" + q.replace(/[\\%_]/g, (karakter) => "\\" + karakter) + "%";
  const filter = and(
    status ? eq(orders.status, status) : undefined,
    q ? or(ilike(orders.orderCode, pola), ilike(orders.customerName, pola)) : undefined,
  );
  const [aktif, riwayat, ringkasan] = await Promise.all([
    db.select(ringkasAdmin).from(orders).where(and(notInArray(orders.status, arsip), filter))
      .orderBy(desc(orders.createdAt), desc(orders.id)),
    db.select(ringkasAdmin).from(orders).where(and(inArray(orders.status, arsip), filter))
      .orderBy(desc(orders.createdAt), desc(orders.id)).limit(batasArsipAdmin),
    db.select({ status: orders.status, jumlah: count() }).from(orders).groupBy(orders.status),
  ]);
  return {
    aktif, arsip: riwayat,
    perluDitangani: ringkasan.reduce((jumlah, p) => selesaiDitangani(p.status) ? jumlah : jumlah + p.jumlah, 0),
    jumlahArsip: ringkasan.reduce((jumlah, p) => selesaiDitangani(p.status) ? jumlah + p.jumlah : jumlah, 0),
  };
}

export async function bacaPesananNeon(db: PembacaDatabase, filter?: SQL): Promise<PesananTersimpan[]> {
  const statusBuktiTerakhir = db.select({ status: paymentProofs.reviewStatus }).from(paymentProofs)
    .where(eq(paymentProofs.orderId, orders.id)).orderBy(desc(paymentProofs.uploadedAt), desc(paymentProofs.id)).limit(1);
  const daftar = await db.select({
    pesanan: orders, statusBukti: sql<StatusBuktiTransfer | null>`(${statusBuktiTerakhir})`,
  }).from(orders)
    .leftJoin(customers, eq(customers.id, orders.customerId))
    .where(filter);
  if (!daftar.length) return [];

  const ids = daftar.map(({ pesanan }) => pesanan.id);
  const rincian = await db.select({ item: orderItems, produk: products.slug, paket: bundles.slug })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .leftJoin(bundles, eq(bundles.id, orderItems.bundleId))
    .where(inArray(orderItems.orderId, ids));
  const pengurangan = [...new Set(rincian.flatMap(({ item }) => item.stockDeductions.map(({ productId }) => productId)))];
  const komponen = pengurangan.length
    ? await db.select({ id: products.id, slug: products.slug }).from(products).where(inArray(products.id, pengurangan))
    : [];
  const slug = new Map(komponen.map((p) => [p.id, p.slug]));
  const perPesanan = new Map<string, BarisPesanan[]>();
  for (const { item, produk, paket } of rincian) {
    const baris = perPesanan.get(item.orderId) ?? [];
    baris.push({
      productId: produk ?? undefined, bundleId: paket ?? undefined, name: item.name, unit: item.unit,
      qty: item.qty, unitPrice: item.unitPrice, lineTotal: item.lineTotal,
      stockDeductions: item.stockDeductions.map((p) => ({ productId: slug.get(p.productId) ?? p.productId, qty: p.qty })),
    });
    perPesanan.set(item.orderId, baris);
  }

  return daftar.map(({ pesanan, statusBukti }) => {
    return {
      id: pesanan.id, orderCode: pesanan.orderCode, publicToken: pesanan.publicToken,
      type: pesanan.type, status: pesanan.status, paymentMethod: pesanan.paymentMethod, paymentStatus: pesanan.paymentStatus,
      customerName: pesanan.customerName, customerPhone: pesanan.customerPhone,
      zoneName: pesanan.zoneName, areaName: pesanan.areaName, address: pesanan.address, voucherCode: pesanan.voucherCode,
      subtotal: pesanan.subtotal, discount: pesanan.discount, shippingFee: pesanan.shippingFee, total: pesanan.total,
      placedOutsideHours: pesanan.placedOutsideHours,
      createdAt: pesanan.createdAt.toISOString(),
      updatedAt: pesanan.updatedAt.toISOString(),
      estimatedAt: pesanan.estimatedAt?.toISOString() ?? null,
      completedAt: pesanan.completedAt?.toISOString() ?? null,
      voucherId: pesanan.voucherId ?? undefined,
      cancelReason: pesanan.cancelReason ?? undefined,
      pengaturanSaatPesan: pesanan.pengaturanSaatPesan ?? undefined,
      items: perPesanan.get(pesanan.id) ?? [],
      statusBukti: statusBukti ?? undefined,
    };
  });
}

export function identitasPesanan(id: string) {
  return polaIdPesanan.test(id) ? eq(orders.id, id) : eq(orders.orderCode, id);
}

export async function riwayatBuktiTransfer(orderId: string) {
  return bukaDatabase().select({
    id: paymentProofs.id, contentType: paymentProofs.contentType, status: paymentProofs.reviewStatus,
    uploadedAt: paymentProofs.uploadedAt, reviewedAt: paymentProofs.reviewedAt,
  }).from(paymentProofs).where(eq(paymentProofs.orderId, orderId))
    .orderBy(desc(paymentProofs.uploadedAt), desc(paymentProofs.id));
}

export async function bukaBerkasBuktiTransfer(id: string, buktiId?: string) {
  if (buktiId !== undefined && !polaIdPesanan.test(buktiId)) return;
  const [bukti] = await bukaDatabase().select({
    data: paymentProofs.data, mime: paymentProofs.contentType,
  }).from(paymentProofs).innerJoin(orders, eq(orders.id, paymentProofs.orderId))
    .where(and(identitasPesanan(id), buktiId ? eq(paymentProofs.id, buktiId) : undefined))
    .orderBy(desc(paymentProofs.uploadedAt), desc(paymentProofs.id)).limit(1);
  return bukti && jenisBuktiValid(bukti.mime) ? { data: bukti.data, mime: bukti.mime } : undefined;
}

export async function pulihkanPersediaan(tx: TransaksiDatabase, id: string, voucherId?: string) {
  const rincian = await tx.select({ pengurangan: orderItems.stockDeductions }).from(orderItems).where(eq(orderItems.orderId, id));
  const jumlah = new Map<string, number>();
  for (const { pengurangan } of rincian) {
    for (const { productId, qty } of pengurangan) {
      jumlah.set(productId, (jumlah.get(productId) ?? 0) + keRibuan(qty));
    }
  }
  for (const [productId, qty] of [...jumlah].sort(([a], [b]) => a.localeCompare(b))) {
    const [produk] = await tx.update(products).set({
      stockQty: sql`${products.stockQty} + ${String(qty / 1000)}::numeric`, updatedAt: new Date(),
    }).where(eq(products.id, productId)).returning({ id: products.id });
    if (!produk) throw new Error("Produk untuk pengembalian persediaan tidak ditemukan.");
  }
  if (voucherId) {
    await tx.update(vouchers).set({
      usedCount: sql`greatest(0, ${vouchers.usedCount} - 1)`,
    }).where(eq(vouchers.id, voucherId));
  }
}
