import type { CaraTerima, MetodePembayaran } from "./checkout";

export type StatusPesanan = "menunggu_pembayaran" | "baru" | "diproses" | "diantar" | "siap_diambil" | "selesai" | "dibatalkan";
export type StatusPembayaran = "belum_dibayar" | "menunggu_verifikasi" | "lunas" | "gagal" | "kedaluwarsa";

export const labelStatus: Record<StatusPesanan, string> = {
  menunggu_pembayaran: "Menunggu pembayaran",
  baru: "Pesanan diterima",
  diproses: "Sedang diproses",
  diantar: "Sedang diantar",
  siap_diambil: "Siap diambil",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const statusBisaBatal: StatusPesanan[] = ["menunggu_pembayaran", "baru"];

export function bisaBatal(status: StatusPesanan) {
  return statusBisaBatal.includes(status);
}

export const polaIdPesanan = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const polaToken = /^(?:[A-Za-z0-9_-]{43}|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})$/;
export const BATAS_BUKTI = 2 * 1024 * 1024;
export const jenisBuktiTransfer = ["image/jpeg", "image/png", "application/pdf"] as const;
export const statusBuktiTransfer = ["menunggu_verifikasi", "diterima", "ditolak", "dibatalkan"] as const;
export const pesanFormatBukti = "Unggah bukti JPG, PNG, atau PDF yang valid.";
export const pesanBuktiTerlaluBesar = "Bukti transfer maksimal 2 MB.";
export type JenisBuktiTransfer = typeof jenisBuktiTransfer[number];
export type StatusBuktiTransfer = typeof statusBuktiTransfer[number];

export function jenisBuktiValid(jenis: string): jenis is JenisBuktiTransfer {
  return jenisBuktiTransfer.some((diizinkan) => jenis === diizinkan);
}

export type RingkasPesanan = {
  token: string;
  kode: string;
  status: StatusPesanan;
  type: CaraTerima;
  total: number;
  createdAt: string;
};

export type DetailPesanan = RingkasPesanan & {
  paymentMethod: MetodePembayaran;
  paymentStatus: StatusPembayaran;
  statusBukti?: StatusBuktiTransfer;
  customerName: string;
  zoneName: string | null;
  areaName: string | null;
  address: string | null;
  placedOutsideHours: boolean;
  estimatedAt: string | null;
  completedAt: string | null;
  cancelReason?: string;
  updatedAt: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  items: { name: string; unit: string; qty: string; unitPrice: number; lineTotal: number }[];
};

export type BarangBeliLagi = {
  productId: string;
  nama: string;
  satuan: string;
  qty: string;
};
