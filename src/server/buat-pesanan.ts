import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { bundles, deliveryZones, orderItems, orders, products, vouchers } from "@/db/schema";
import type { AkunPembeli } from "./akun-pembeli";
import { jadwalToko, type BalasanCheckout, type FieldCheckout } from "@/lib/checkout";
import { polaIdPesanan } from "@/lib/pesanan";
import { keRibuan } from "@/lib/produk";
import { calculateOrder, objek, validasiPembeli } from "./checkout";
import { denganTransaksi } from "./neon";


type Balasan = { status: number; data: BalasanCheckout };

class PesananDitolak extends Error {
  constructor(readonly kolom: FieldCheckout, pesan: string) {
    super(pesan);
  }
}

function balasanSukses(p: { orderCode: string; publicToken: string }, milikAkun: boolean): BalasanCheckout {
  return { pesanan: { kode: p.orderCode, token: p.publicToken, milikAkun: milikAkun || undefined } };
}

export async function buatPesanan(body: unknown, akun?: AkunPembeli | null): Promise<Balasan> {
  const input = objek(body);
  if (input.akunDiperlukan === true && !akun) {
    return { status: 401, data: { galat: { umum: "Sesi akun sudah berakhir. Masuk kembali untuk menyimpan pesanan ke akun." } } };
  }
  if (typeof input.idPermintaan !== "string" || !polaIdPesanan.test(input.idPermintaan)
    || input.idPermintaan[14] !== "4" || !/[89ab]/i.test(input.idPermintaan[19])) {
    return { status: 400, data: { galat: { umum: "Permintaan belum lengkap. Muat ulang halaman dan coba lagi." } } };
  }
  // Kunci acak dari checkout terpisah dari ID internal dan token pelacakan.
  const id = randomUUID();
  const requestHash = createHash("sha256").update(input.idPermintaan.toLowerCase()).digest("hex");
  const barang = Array.isArray(input.barang) ? input.barang.map((nilai) => {
    const { productId, qty } = objek(nilai);
    return [productId, qty];
  }) : null;
  const payloadHash = createHash("sha256").update(JSON.stringify([
    input.idPermintaan.toLowerCase(), barang, input.cara, input.wilayah, input.voucher,
    input.nama, input.telepon, input.alamat, input.pembayaran,
  ])).digest("hex");

  try {
    return await denganTransaksi<Balasan>(async (tx) => {
      const [lama] = await tx.select({
        orderCode: orders.orderCode, publicToken: orders.publicToken, payloadHash: orders.payloadHash,
        customerId: orders.customerId, firebaseUid: orders.customerFirebaseUid,
      }).from(orders).where(eq(orders.requestHash, requestHash)).limit(1);
      if (lama) {
        const pemilikCocok = akun
          ? lama.firebaseUid === akun.firebaseUid || (!lama.firebaseUid && lama.customerId === akun.customerId)
          : !lama.customerId && !lama.firebaseUid;
        if (!pemilikCocok || lama.payloadHash !== payloadHash) {
          return { status: 409, data: { galat: { umum: "Permintaan sudah digunakan. Periksa riwayat pesanan sebelum mencoba lagi." } } };
        }
        return { status: 200, data: balasanSukses(lama, Boolean(akun)) };
      }

      const waktu = new Date();
      const hasil = await calculateOrder(body, waktu.getTime(), tx);
      const { cara, wilayah, zona, kode, voucherId, items, ringkasan, galat, pengantaran, rekening, perbaruiDalam } = hasil;
      const pembeli = validasiPembeli(body, cara);
      const masalah = { ...galat, ...pembeli.galat };
      if ([ringkasan.subtotal, ringkasan.total ?? 0, ...items.map((item) => item.lineTotal)].some((nilai) => nilai > 2_147_483_647)) {
        masalah.barang ??= "Total belanja terlalu besar. Kurangi jumlah barang.";
      }
      if (Object.keys(masalah).length || !cara || !pembeli.pembayaran || ringkasan.total === null || ringkasan.ongkir === null) {
        return { status: 422, data: { ringkasan, galat: masalah, pengantaran, perbaruiDalam } };
      }

      const jumlah = new Map<string, number>();
      for (const item of items) {
        for (const { productId, qty } of item.stockDeductions) {
          jumlah.set(productId, (jumlah.get(productId) ?? 0) + keRibuan(qty));
        }
      }
      const idProduk = new Map<string, string>();
      for (const [slug, nilai] of [...jumlah].sort(([a], [b]) => a.localeCompare(b))) {
        const qty = String(nilai / 1000);
        const [produk] = await tx.update(products)
          .set({ stockQty: sql`${products.stockQty} - ${qty}::numeric`, updatedAt: waktu })
          .where(and(eq(products.slug, slug), eq(products.isActive, true), gte(products.stockQty, qty)))
          .returning({ id: products.id });
        if (!produk) throw new PesananDitolak("barang", "Stok barang atau isi paket tidak cukup. Periksa kembali keranjang.");
        idProduk.set(slug, produk.id);
      }

      if (voucherId) {
        const [voucher] = await tx.update(vouchers).set({ usedCount: sql`${vouchers.usedCount} + 1` })
          .where(and(eq(vouchers.id, voucherId), eq(vouchers.isActive, true),
            lte(vouchers.startsAt, waktu), gt(vouchers.endsAt, waktu), lt(vouchers.usedCount, vouchers.quota)))
          .returning({ id: vouchers.id });
        if (!voucher) throw new PesananDitolak("voucher", `Voucher ${kode} sudah tidak tersedia. Periksa kembali kode voucher.`);
      }

      const [wilayahNeon] = zona
        ? await tx.select({ id: deliveryZones.id }).from(deliveryZones).where(eq(deliveryZones.slug, zona.id))
        : [];
      if (zona && !wilayahNeon) throw new PesananDitolak("wilayah", "Wilayah pengantaran sudah berubah. Pilih wilayah lagi.");
      const alamatAntar = cara === "antar"
        ? { zoneId: wilayahNeon?.id, areaName: wilayah, address: pembeli.alamat }
        : {};

      const kodePesanan = `KLP-${randomBytes(3).toString("hex").toUpperCase()}`;
      const publicToken = randomBytes(32).toString("base64url");
      await tx.insert(orders).values({
        id, requestHash, payloadHash, orderCode: kodePesanan, publicToken, type: cara, customerId: akun?.customerId, customerFirebaseUid: akun?.firebaseUid,
        status: pembeli.pembayaran === "cod" ? "baru" : "menunggu_pembayaran",
        paymentMethod: pembeli.pembayaran, customerName: pembeli.nama, customerPhone: pembeli.telepon,
        ...alamatAntar, zoneName: zona?.nama, voucherId, voucherCode: kode || null,
        subtotal: ringkasan.subtotal, discount: ringkasan.potongan, shippingFee: ringkasan.ongkir, total: ringkasan.total,
        placedOutsideHours: jadwalToko(waktu.getTime(), pengantaran).tutup,
        pengaturanSaatPesan: {
          jamBuka: pengantaran.jamBuka, jamTutup: pengantaran.jamTutup,
          alamatToko: cara === "ambil" ? pengantaran.alamatToko : undefined,
          rekening: pembeli.pembayaran === "transfer_manual" ? rekening : undefined,
        },
        createdAt: waktu, updatedAt: waktu,
      });

      const paket = items.flatMap((item) => item.bundleId ? [item.bundleId] : []);
      const idPaket = new Map(paket.length
        ? (await tx.select({ id: bundles.id, slug: bundles.slug }).from(bundles).where(inArray(bundles.slug, paket)))
          .map(({ id, slug }) => [slug, id])
        : []);
      await tx.insert(orderItems).values(items.map((item) => {
        const productId = item.productId ? idProduk.get(item.productId) : undefined;
        const bundleId = item.bundleId ? idPaket.get(item.bundleId) : undefined;
        if (!productId && !bundleId) throw new PesananDitolak("barang", "Barang berubah. Periksa kembali keranjang.");
        return {
          orderId: id, productId, bundleId, name: item.name, unit: item.unit, qty: item.qty,
          unitPrice: item.unitPrice, lineTotal: item.lineTotal,
          stockDeductions: item.stockDeductions.map(({ productId: slug, qty }) => {
            const produk = idProduk.get(slug);
            if (!produk) throw new PesananDitolak("barang", "Isi paket berubah. Periksa kembali keranjang.");
            return { productId: produk, qty };
          }),
        };
      }));
      return { status: 201, data: balasanSukses({ orderCode: kodePesanan, publicToken }, Boolean(akun)) };
    }, ["orders_request_hash_unique", "orders_pkey", "orders_order_code_unique", "orders_public_token_unique"]);
  } catch (error) {
    if (error instanceof PesananDitolak) {
      return { status: 422, data: { galat: { [error.kolom]: error.message } } };
    }
    throw error;
  }
}
