import type { KonfigurasiCheckout } from "./checkout";

export type RekeningTransfer = { bank: string; nomor: string; atasNama: string };
export type PengaturanToko = KonfigurasiCheckout & { rekening?: RekeningTransfer };
export type PengaturanSaatPesan = Pick<PengaturanToko, "jamBuka" | "jamTutup"> & {
  alamatToko?: string | null;
  rekening?: RekeningTransfer;
};

export type HasilPengaturan = { pesan: string; galat?: Record<string, string>; versi?: number };

export const kanalPengaturanToko = "kelontong-pengaturan";

export function kunciWilayah(nama: string) {
  return nama.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}
