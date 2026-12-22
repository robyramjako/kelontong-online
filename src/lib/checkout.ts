export type CaraTerima = "antar" | "ambil";
export type MetodePembayaran = "cod" | "transfer_manual" | "midtrans";

export type FieldCheckout =
  | "barang" | "cara" | "wilayah" | "minimum" | "voucher"
  | "nama" | "telepon" | "alamat" | "pembayaran" | "umum";

export type GalatCheckout = Partial<Record<FieldCheckout, string>>;

export type RingkasanCheckout = {
  subtotal: number;
  diskonPromo: number;
  potongan: number;
  ongkir: number | null;
  total: number | null;
  gratisOngkir: boolean;
};

export type BalasanCheckout = {
  ringkasan?: RingkasanCheckout;
  pengantaran?: KonfigurasiCheckout;
  perbaruiDalam?: number;
  galat?: GalatCheckout;
  pesanan?: { kode: string; token: string; milikAkun?: true };
};

export type KonfigurasiCheckout = {
  namaToko: string;
  alamatToko: string | null;
  whatsappToko: string | null;
  versi: number;
  minimumAntar: number;
  jamBuka: string;
  jamTutup: string;
  ambangGratisOngkir: number;
  zona: { id: string; nama: string; ongkir: number; wilayah: string[] }[];
};

const jamJakarta = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function jadwalToko(waktu: number, konfigurasi: Pick<KonfigurasiCheckout, "jamBuka" | "jamTutup">) {
  const menit = (jam: string) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(-2));
  const sekarang = menit(jamJakarta.format(waktu));
  const sebelumBuka = sekarang < menit(konfigurasi.jamBuka);
  const sesudahTutup = sekarang >= menit(konfigurasi.jamTutup);
  return { tutup: sebelumBuka || sesudahTutup, besok: sesudahTutup };
}
