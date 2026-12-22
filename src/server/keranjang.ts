import "server-only";
import { bacaBarangKeranjang } from "./produk";
import type { PembacaDatabase } from "./neon";
import { formatJumlah, hargaPromo, keRibuan, type Produk } from "@/lib/produk";
import type { BarisKeranjang, JumlahBarangKeranjang, RingkasanKeranjang } from "@/lib/ringkasan-keranjang";

function pesanStok(produk: Produk, stok: number) {
  return `Stok ${produk.name} tinggal ${formatJumlah(stok / 1000)} ${produk.unit} untuk keranjang ini. Kurangi jumlah atau hapus dari keranjang.`;
}

function periksaJumlah(produk: Produk, qty: number, stok: number) {
  const langkah = keRibuan(produk.qtyStep);
  if (qty > stok) return pesanStok(produk, stok);
  if (!langkah) return "Barang belum memiliki kelipatan jual yang valid.";
  if (qty < langkah || qty % langkah !== 0) {
    return `${produk.name} dijual per ${formatJumlah(langkah / 1000)} ${produk.unit}. Sesuaikan jumlahnya.`;
  }
}

export function hargaBaris(harga: number, qty: number) {
  return Number((BigInt(harga) * BigInt(qty) + BigInt(500)) / BigInt(1000));
}

export async function ringkasKeranjang(items: JumlahBarangKeranjang[], waktu = Date.now(), db?: PembacaDatabase) {
  const penguranganStok = new Map<string, JumlahBarangKeranjang[]>();
  if (items.length === 0) {
    const ringkasan: RingkasanKeranjang = { baris: [], subtotal: 0, perbaruiDalam: 30_000 };
    return { ringkasan, penguranganStok };
  }

  const { barang, komponen } = await bacaBarangKeranjang(items.map((item) => item.productId), db);
  const katalog = new Map(barang.map((produk) => [produk.id, produk]));
  const komponenPaket = new Map<string, typeof komponen>();
  for (const bagian of komponen) {
    const isi = komponenPaket.get(bagian.paketId) ?? [];
    isi.push(bagian);
    komponenPaket.set(bagian.paketId, isi);
  }
  const stokKomponen = new Map(komponen.map((bagian) => [bagian.productId, keRibuan(bagian.stockQty)]));
  const totalPakai = new Map<string, number>();
  let perbaruiDalam = 30_000;

  const baris = items.map(({ productId, qty: nilai }) => {
    const produk = katalog.get(productId);
    const qty = keRibuan(nilai);
    if (!produk) {
      return {
        productId, qty, stok: 0, harga: 0, hargaItem: 0, pakai: [],
        galat: "Barang tidak tersedia. Hapus barang ini untuk melanjutkan belanja.",
      };
    }

    for (const tanggal of [produk.promoStartsAt, produk.promoEndsAt]) {
      if (!tanggal) continue;
      const jeda = Date.parse(tanggal) - waktu;
      if (jeda > 0) perbaruiDalam = Math.min(perbaruiDalam, jeda);
    }

    const stok = keRibuan(produk.stockQty);
    const harga = hargaPromo(produk, waktu) ?? produk.price;
    const hargaItem = hargaBaris(harga, qty);
    const galat = periksaJumlah(produk, qty, stok)
      ?? (Number.isSafeInteger(hargaItem) ? undefined : "Nilai barang terlalu besar. Kurangi jumlahnya.");
    const isi = produk.isBundle ? komponenPaket.get(productId) ?? [] : [{ productId, qty: "1" }];
    const pakai = isi.flatMap((bagian) => {
      const perUnit = produk.isBundle ? keRibuan(bagian.qty) : 1000;
      if (!perUnit) return [];
      const jumlah = galat ? 0 : qty * perUnit / 1000;
      totalPakai.set(bagian.productId, (totalPakai.get(bagian.productId) ?? 0) + jumlah);
      return [{ productId: bagian.productId, perUnit, jumlah }];
    });

    return {
      productId, qty, produk, stok, harga, hargaItem: Number.isSafeInteger(hargaItem) ? hargaItem : 0, galat, pakai,
    };
  }).map(({ pakai, ...baris }): BarisKeranjang => {
    const { produk, qty, galat } = baris;
    if (!produk) return baris;

    let stok = baris.stok;
    for (const bagian of pakai) {
      const stokAsli = stokKomponen.get(bagian.productId) ?? baris.stok;
      const dipakaiBarangLain = (totalPakai.get(bagian.productId) ?? 0) - bagian.jumlah;
      const stokSisa = Math.max(0, stokAsli - dipakaiBarangLain);
      const stokProduk = produk.isBundle ? Math.floor(stokSisa / bagian.perUnit) * 1000 : stokSisa;
      stok = Math.min(stok, stokProduk);
    }
    const validasi = qty > stok ? pesanStok(produk, stok) : galat;
    if (!validasi) {
      penguranganStok.set(baris.productId, pakai.map(({ productId, jumlah }) => ({ productId, qty: String(jumlah / 1000) })));
    }
    return { ...baris, stok, galat: validasi };
  });

  const subtotal = baris.reduce((jumlah, item) => jumlah + item.hargaItem, 0);
  if (!Number.isSafeInteger(subtotal)) {
    const ringkasan: RingkasanKeranjang = {
      baris: baris.map((item) => ({ ...item, galat: item.galat ?? "Nilai keranjang terlalu besar. Kurangi jumlah barang." })),
      subtotal: 0,
      perbaruiDalam,
    };
    return { ringkasan, penguranganStok };
  }
  return { ringkasan: { baris, subtotal, perbaruiDalam }, penguranganStok };
}
