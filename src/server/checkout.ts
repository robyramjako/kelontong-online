import "server-only";
import type { CaraTerima, GalatCheckout, MetodePembayaran, RingkasanCheckout } from "@/lib/checkout";
import type { StatusBuktiTransfer, StatusPembayaran, StatusPesanan } from "@/lib/pesanan";
import { eq, sql } from "drizzle-orm";
import { vouchers } from "@/db/schema";
import { keRibuan, rupiah } from "@/lib/produk";
import { kunciWilayah, type PengaturanSaatPesan } from "@/lib/pengaturan-toko";
import { hargaBaris, ringkasKeranjang } from "./keranjang";
import { bukaDatabase, type PembacaDatabase } from "./neon";
import { bacaPengaturanCheckout } from "./pengaturan-toko";

export type BarisPesanan = {
  productId?: string;
  bundleId?: string;
  name: string;
  unit: string;
  qty: string;
  unitPrice: number;
  lineTotal: number;
  stockDeductions: { productId: string; qty: string }[];
};

export type PesananTersimpan = {
  id: string;
  orderCode: string;
  publicToken: string;
  type: CaraTerima;
  status: StatusPesanan;
  paymentMethod: MetodePembayaran;
  paymentStatus: StatusPembayaran;
  customerName: string;
  customerPhone: string;
  zoneName: string | null;
  areaName: string | null;
  address: string | null;
  voucherCode: string | null;
  voucherId?: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  placedOutsideHours: boolean;
  pengaturanSaatPesan?: PengaturanSaatPesan;
  createdAt: string;
  updatedAt: string;
  estimatedAt: string | null;
  completedAt: string | null;
  cancelReason?: string;
  statusBukti?: StatusBuktiTransfer;
  items: BarisPesanan[];
};

export function objek(nilai: unknown): Record<string, unknown> {
  return nilai && typeof nilai === "object" && !Array.isArray(nilai)
    ? nilai as Record<string, unknown>
    : {};
}

function teks(nilai: unknown) {
  return typeof nilai === "string" ? nilai.trim() : "";
}

function jumlahBarang(data: unknown, galat: GalatCheckout) {
  const jumlah = new Map<string, number>();
  if (!Array.isArray(data) || !data.length || data.length > 200) {
    galat.barang = "Pilih barang dari katalog sebelum membuat pesanan.";
    return jumlah;
  }

  for (const nilai of data) {
    const item = objek(nilai);
    const id = teks(item.productId);
    const qty = keRibuan(teks(item.qty));
    const total = (jumlah.get(id) ?? 0) + qty;
    if (!id || id.length > 180 || !qty || !Number.isSafeInteger(total) || total > 9_999_999_999) {
      galat.barang = "Ada jumlah barang yang tidak valid. Periksa kembali keranjang Anda.";
      return new Map<string, number>();
    }
    jumlah.set(id, total);
  }
  return jumlah;
}

function potonganVoucher(kode: string, subtotal: number, waktu: number, galat: GalatCheckout, voucher?: typeof vouchers.$inferSelect) {
  if (!kode) return 0;
  if (!voucher) galat.voucher = "Kode voucher tidak ditemukan. Periksa kembali kodenya.";
  else if (!voucher.isActive) galat.voucher = `Voucher ${kode} sudah tidak aktif.`;
  else if (waktu >= voucher.endsAt.getTime()) galat.voucher = `Voucher ${kode} sudah kedaluwarsa.`;
  else if (waktu < voucher.startsAt.getTime()) galat.voucher = `Voucher ${kode} belum berlaku.`;
  else if (voucher.usedCount >= voucher.quota) galat.voucher = `Kuota voucher ${kode} sudah habis.`;
  else if (subtotal < voucher.minPurchase) {
    galat.voucher = `Voucher ${kode} butuh belanja minimal ${rupiah(voucher.minPurchase)}. Tambah ${rupiah(voucher.minPurchase - subtotal)} lagi.`;
  } else {
    const potongan = voucher.type === "persen"
      ? Number(BigInt(subtotal) * BigInt(voucher.value) / BigInt(100))
      : voucher.value;
    return Math.min(subtotal, potongan);
  }
  return 0;
}

export async function calculateOrder(body: unknown, waktu = Date.now(), db: PembacaDatabase = bukaDatabase()) {
  const input = objek(body);
  const galat: GalatCheckout = {};
  const barang = jumlahBarang(input.barang, galat);
  const kode = teks(input.voucher).toUpperCase();

  const [{ ringkasan: keranjang, penguranganStok }, { pengantaran, rekening }, [voucher]] = await Promise.all([
    ringkasKeranjang([...barang].map(([productId, qty]) => ({ productId, qty: String(qty / 1000) })), waktu, db),
    bacaPengaturanCheckout(db),
    kode && kode.length <= 100
      ? db.select().from(vouchers).where(eq(sql`upper(${vouchers.code})`, kode)).limit(1)
      : [],
  ]);

  const items: BarisPesanan[] = [];
  let diskonPromo = 0;
  for (const baris of keranjang.baris) {
    const { productId, produk, qty, harga, hargaItem } = baris;
    if (baris.galat || !produk) {
      galat.barang ??= baris.galat ?? "Ada barang yang tidak tersedia. Periksa kembali keranjang Anda.";
      continue;
    }
    diskonPromo += hargaBaris(produk.price, qty) - hargaItem;
    items.push({
      ...(produk.isBundle ? { bundleId: productId } : { productId }),
      name: produk.name, unit: produk.unit, qty: String(qty / 1000), unitPrice: harga,
      lineTotal: hargaItem, stockDeductions: penguranganStok.get(productId) ?? [],
    });
  }

  const cara: CaraTerima | null = input.cara === "antar" || input.cara === "ambil" ? input.cara : null;
  if (!cara) galat.cara = "Pilih Antar ke rumah atau Ambil di toko.";
  const masukanWilayah = cara === "antar" ? kunciWilayah(teks(input.wilayah)) : "";
  const zona = masukanWilayah ? pengantaran.zona.find((z) => z.wilayah.some((w) => kunciWilayah(w) === masukanWilayah)) : undefined;
  const wilayah = zona?.wilayah.find((w) => kunciWilayah(w) === masukanWilayah) ?? "";
  if (cara === "antar" && !zona) {
    galat.wilayah = masukanWilayah ? "Alamat di luar jangkauan 5 km. Pilih Ambil di toko." : "Pilih wilayah pengantaran.";
  }

  const subtotal = items.reduce((jumlah, item) => jumlah + item.lineTotal, 0);
  const minimumAntar = pengantaran.minimumAntar;
  if (cara === "antar" && !galat.barang && subtotal < minimumAntar) {
    galat.minimum = `Belanja antar minimal ${rupiah(minimumAntar)}. Tambah ${rupiah(minimumAntar - subtotal)} lagi atau pilih Ambil di toko.`;
  }
  const potongan = potonganVoucher(kode, subtotal, waktu, galat, voucher);
  const gratisOngkir = Boolean(zona && subtotal > pengantaran.ambangGratisOngkir);
  const ongkir = cara === "ambil" || gratisOngkir ? 0 : zona?.ongkir ?? null;
  const total = ongkir === null ? null : subtotal - potongan + ongkir;
  if (!Number.isSafeInteger(diskonPromo) || (total !== null && !Number.isSafeInteger(total))) {
    galat.barang ??= "Total belanja terlalu besar. Kurangi jumlah barang.";
  }
  const ringkasan: RingkasanCheckout = {
    subtotal, diskonPromo: Number.isSafeInteger(diskonPromo) ? diskonPromo : 0, potongan, ongkir, gratisOngkir,
    total: Number.isSafeInteger(total) ? total : null,
  };
  let perbaruiDalam = keranjang.perbaruiDalam;
  if (voucher) {
    for (const tanggal of [voucher.startsAt, voucher.endsAt]) {
      const jeda = tanggal.getTime() - waktu;
      if (jeda > 0) perbaruiDalam = Math.min(perbaruiDalam, jeda);
    }
  }
  return { cara, wilayah, zona, kode, voucherId: voucher?.id, items, ringkasan, galat, pengantaran, rekening, perbaruiDalam };
}

export function validasiPembeli(data: unknown, cara: CaraTerima | null) {
  const input = objek(data);
  const nama = teks(input.nama);
  const telepon = teks(input.telepon);
  const alamat = cara === "antar" ? teks(input.alamat) : "";
  const pembayaran: MetodePembayaran | null = input.pembayaran === "cod" || input.pembayaran === "transfer_manual" || input.pembayaran === "midtrans"
    ? input.pembayaran : null;
  const galat: GalatCheckout = {};
  if (nama.length < 2 || nama.length > 60) galat.nama = "Isi nama penerima dengan 2 sampai 60 karakter.";
  if (!/^08\d{8,12}$/.test(telepon)) galat.telepon = "Isi nomor HP yang diawali 08 dan terdiri dari 10 sampai 14 angka.";
  if (cara === "antar" && (alamat.length < 10 || alamat.length > 200)) {
    galat.alamat = "Isi alamat lengkap dengan 10 sampai 200 karakter, termasuk nomor rumah atau patokan.";
  }
  if (!pembayaran) galat.pembayaran = "Pilih cara pembayaran.";
  return { nama, telepon, alamat, pembayaran, galat };
}

