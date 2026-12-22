import type { CaraTerima } from "./checkout";
import { labelStatus, type StatusPembayaran, type StatusPesanan } from "./pesanan";

export const labelPembayaran = {
  cod: "Bayar saat terima (COD)",
  transfer_manual: "Transfer manual",
  midtrans: "Pembayaran online simulasi",
};

export const labelStatusBayar: Record<StatusPembayaran, string> = {
  belum_dibayar: "Belum dibayar",
  menunggu_verifikasi: "Menunggu verifikasi",
  lunas: "Lunas",
  gagal: "Pembayaran gagal",
  kedaluwarsa: "Pembayaran kedaluwarsa",
};

export const statusFilterAdmin = Object.keys(labelStatus) as StatusPesanan[];

export function filterPesananAdmin(params: { q?: string | string[]; status?: string | string[] }) {
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 100) : "",
    status: statusFilterAdmin.find((status) => status === params.status),
  };
}

export function kueriPesananAdmin({ q, status }: ReturnType<typeof filterPesananAdmin>) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  const kueri = params.toString();
  return kueri ? `?${kueri}` : "";
}

export function selesaiDitangani(status: StatusPesanan) {
  return status === "selesai" || status === "dibatalkan";
}

export function langkahAdmin(status: StatusPesanan, cara: CaraTerima) {
  if (status === "baru") return { aksi: "diproses", label: "Tandai Diproses" } as const;
  if (status === "diproses") return cara === "antar"
    ? { aksi: "diantar", label: "Tandai Diantar" } as const
    : { aksi: "siap_diambil", label: "Tandai Siap Diambil" } as const;
  if (status === "diantar" || status === "siap_diambil") return { aksi: "selesai", label: "Tandai Selesai" } as const;
  return null;
}

export function bolehUbahEstimasi(status: StatusPesanan) {
  return status !== "menunggu_pembayaran" && !selesaiDitangani(status);
}

export function waktuInputWib(iso: string) {
  const waktu = new Date(iso);
  return new Date(waktu.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

const formatJam = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
const formatTanggal = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium" });
export const jamWib = (iso: string) => formatJam.format(new Date(iso)) + " WIB";
export const tanggalWib = (iso: string) => formatTanggal.format(new Date(iso));
export const perubahanPesananChannel = "kelontong-perubahan-pesanan";
