export type AlamatPembeli = { wilayah: string; alamat: string };
export type DataPembeli = { nama: string; telepon: string; email: string; alamatTersimpan: AlamatPembeli | null };
export type RingkasAkun = { nama: string };

export type HasilFormPembeli = {
  pesan?: string;
  galat?: Partial<Record<"nama" | "telepon" | "email" | "sandi" | "wilayah" | "alamat", string>>;
  ok?: boolean;
};
