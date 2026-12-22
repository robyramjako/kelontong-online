import type { Produk } from "./produk";

export type JumlahBarangKeranjang = { productId: string; qty: string };

export type BarisKeranjang = {
  productId: string;
  qty: number;
  produk?: Produk;
  stok: number;
  harga: number;
  hargaItem: number;
  galat?: string;
};

export type RingkasanKeranjang = {
  baris: BarisKeranjang[];
  subtotal: number;
  perbaruiDalam: number;
};

export function bacaJumlahMasukan(teks: string) {
  const angka = teks.trim().replace(",", ".").replace(/^\./, "0.");
  if (!/^\d{1,7}(?:\.\d{1,3})?$/.test(angka)) return null;
  return Math.round(Number(angka) * 1000);
}
