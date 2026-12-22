import type { Produk } from "./produk";

export type IsiPaket = { productId: string; qty: string };
export type Paket = { id: string; name: string; price: number; isActive: boolean; items: IsiPaket[] };
export type Voucher = {
  id: string;
  kode: string;
  jenis: "persen" | "nominal";
  nilai: number;
  minimum: number;
  kuota: number;
  mulai: string;
  akhir: string;
  aktif: boolean;
};

export type PakaiVersi<T> = T & { versi: string };
export type PilihanProdukPaket = Pick<Produk, "id" | "name" | "unit" | "qtyStep" | "isActive">;
export type JenisEtalase = "produk" | "paket" | "voucher";
export type HasilSimpan = { pesan: string; ok?: true; kolom?: string; baris?: number };
export const kanalEtalase = "kelontong-etalase";
export const satuanProduk = ["kg", "liter", "butir", "bungkus", "pcs"] as const;
