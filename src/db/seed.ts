import { eq, sql } from "drizzle-orm";
import type { NeonDatabase } from "drizzle-orm/neon-serverless";
import paket from "../server/seed/paket.json";
import pengantaran from "../server/seed/pengantaran.json";
import produk from "../server/seed/produk.json";
import voucher from "../server/seed/voucher.json";
import { adminUsers, bundleItems, bundles, deliveryZones, products, storeSettings, vouchers } from "./schema";

const jarakZona: Record<string, string> = {
  "zona-1": "2.0",
  "zona-2": "3.5",
  "zona-3": "5.0",
};

export function kueriSeed(db: Pick<NeonDatabase, "insert" | "select">, admin: Pick<typeof adminUsers.$inferInsert, "email" | "passwordHash">) {
  return [
    db.insert(storeSettings).values({
      id: 1,
      openTime: pengantaran.jamBuka,
      closeTime: pengantaran.jamTutup,
      freeShippingThreshold: pengantaran.ambangGratisOngkir,
      bankName: pengantaran.rekening.bank,
      bankAccountNumber: pengantaran.rekening.nomor,
      bankAccountName: pengantaran.rekening.atasNama,
    }).onConflictDoNothing({ target: storeSettings.id }),
    db.insert(deliveryZones).values(pengantaran.zona.map((zona) => ({
      slug: zona.id,
      name: zona.nama,
      maxKm: jarakZona[zona.id],
      fee: zona.ongkir,
      areas: zona.wilayah,
    }))).onConflictDoNothing({ target: deliveryZones.slug }),
    db.insert(adminUsers).values(admin).onConflictDoNothing({ target: adminUsers.email }),
    db.insert(products).values(produk.map((item) => ({
      slug: item.id,
      name: item.name,
      category: item.kategori,
      unit: item.unit,
      price: item.price,
      qtyStep: item.qtyStep,
      stockQty: item.stockQty,
      isActive: item.isActive,
      promoPrice: item.promoPrice,
      promoStartsAt: item.promoStartsAt ? new Date(item.promoStartsAt) : undefined,
      promoEndsAt: item.promoEndsAt ? new Date(item.promoEndsAt) : undefined,
    }))).onConflictDoNothing({ target: products.slug }),
    db.insert(bundles).values(paket.map((item) => ({
      slug: item.id,
      name: item.name,
      price: item.price,
      isActive: item.isActive,
    }))).onConflictDoNothing({ target: bundles.slug }),
    db.insert(bundleItems).values(paket.flatMap((item) => {
      const paketId = db.select({ id: bundles.id }).from(bundles).where(eq(bundles.slug, item.id));
      return item.items.map(({ productId, qty }) => {
        const produkId = db.select({ id: products.id }).from(products).where(eq(products.slug, productId));
        return { bundleId: sql`(${paketId})`, productId: sql`(${produkId})`, qty };
      });
    })).onConflictDoNothing({ target: [bundleItems.bundleId, bundleItems.productId] }),
    db.insert(vouchers).values(voucher.map((item) => ({
      code: item.kode,
      type: item.jenis === "persen" ? "persen" as const : "nominal" as const,
      value: item.nilai,
      minPurchase: item.minimum,
      quota: item.kuota,
      startsAt: new Date(item.mulai),
      endsAt: new Date(item.akhir),
      isActive: item.aktif,
    }))).onConflictDoNothing({ target: vouchers.code }),
  ] as const;
}
