import "server-only";
import { and, eq, ilike, inArray, sql, type SQL } from "drizzle-orm";
import { bundleItems, bundles, products } from "@/db/schema";
import type { Produk } from "@/lib/produk";
import { bukaDatabase, type PembacaDatabase } from "./neon";

const bandingkanNama = new Intl.Collator("id-ID");
const kategoriPaket = "sembako";

async function bacaProduk(db: PembacaDatabase, filter?: SQL): Promise<Produk[]> {
  const baris = await db.select({
    id: products.slug,
    name: products.name,
    kategori: products.category,
    unit: products.unit,
    price: products.price,
    qtyStep: products.qtyStep,
    stockQty: products.stockQty,
    isActive: products.isActive,
    promoPrice: products.promoPrice,
    promoStartsAt: products.promoStartsAt,
    promoEndsAt: products.promoEndsAt,
  }).from(products).where(and(eq(products.isActive, true), filter));

  return baris.map(({ promoPrice, promoStartsAt, promoEndsAt, ...produk }) => ({
    ...produk,
    promoPrice: promoPrice ?? undefined,
    promoStartsAt: promoStartsAt?.toISOString(),
    promoEndsAt: promoEndsAt?.toISOString(),
  }));
}

async function bacaPaket(db: PembacaDatabase, filter?: SQL): Promise<Produk[]> {
  // Isi dengan stok terendah menentukan jumlah paket yang masih bisa dijual.
  const stokPaket = sql<string>`min(case
    when ${products.isActive} and ${bundleItems.qty} > 0
      and mod(${bundleItems.qty}, nullif(${products.qtyStep}, 0)) = 0
    then greatest(floor(${products.stockQty} / nullif(${bundleItems.qty}, 0)), 0)
    else 0
  end)::text`;
  const baris = await db.select({
    id: bundles.slug,
    name: bundles.name,
    price: bundles.price,
    stockQty: stokPaket,
    isActive: bundles.isActive,
  }).from(bundles)
    .leftJoin(bundleItems, eq(bundleItems.bundleId, bundles.id))
    .leftJoin(products, eq(products.id, bundleItems.productId))
    .where(and(eq(bundles.isActive, true), filter))
    .groupBy(bundles.id)
    .having(sql`count(${bundleItems.productId}) > 0 and bool_and(${products.isActive} is true)`);

  return baris.map((paket) => ({
    ...paket, kategori: kategoriPaket, unit: "paket", qtyStep: "1", isBundle: true,
  }));
}

export async function daftarProduk(q: string, kategori: string, sertakanPaket = false) {
  const kataKunci = q.trim();
  const polaNama = kataKunci ? `%${kataKunci.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  const kategoriDipilih = kategori.trim().toLocaleLowerCase("id-ID");
  const db = bukaDatabase();

  const [produk, paket] = await Promise.all([
    bacaProduk(db, and(
      polaNama ? ilike(products.name, polaNama) : undefined,
      kategoriDipilih ? eq(products.category, kategoriDipilih) : undefined,
    )),
    sertakanPaket && (!kategoriDipilih || kategoriDipilih === kategoriPaket)
      ? bacaPaket(db, polaNama ? ilike(bundles.name, polaNama) : undefined)
      : [],
  ]);
  return [...produk, ...paket].sort((a, b) => bandingkanNama.compare(a.name, b.name));
}

export async function cariProduk(id: string) {
  const db = bukaDatabase();
  const [produk] = await bacaProduk(db, eq(products.slug, id));
  if (produk) return produk;
  const [paket] = await bacaPaket(db, eq(bundles.slug, id));
  return paket;
}

export async function bacaBarangKeranjang(ids: string[], db: PembacaDatabase = bukaDatabase()) {
  const [produk, paket, komponen] = await Promise.all([
    bacaProduk(db, inArray(products.slug, ids)),
    bacaPaket(db, inArray(bundles.slug, ids)),
    db.select({
      paketId: bundles.slug,
      productId: products.slug,
      qty: bundleItems.qty,
      stockQty: products.stockQty,
    }).from(bundleItems)
      .innerJoin(bundles, eq(bundles.id, bundleItems.bundleId))
      .innerJoin(products, eq(products.id, bundleItems.productId))
      .where(and(eq(bundles.isActive, true), inArray(bundles.slug, ids))),
  ]);
  return { barang: [...paket, ...produk], komponen };
}
