import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { deliveryZones, storeSettings } from "@/db/schema";
import type { KonfigurasiCheckout } from "@/lib/checkout";
import { kunciWilayah, type HasilPengaturan, type PengaturanToko } from "@/lib/pengaturan-toko";
import { bukaDatabase, denganTransaksi, type PembacaDatabase } from "./neon";

export async function bacaPengaturan(db: PembacaDatabase = bukaDatabase()): Promise<PengaturanToko> {
  const data = await db.select({
    toko: storeSettings,
    zona: { id: deliveryZones.slug, nama: deliveryZones.name, ongkir: deliveryZones.fee, wilayah: deliveryZones.areas },
  }).from(storeSettings).leftJoin(deliveryZones, sql`true`).where(eq(storeSettings.id, 1))
    .orderBy(asc(deliveryZones.maxKm), asc(deliveryZones.slug));

  const toko = data[0]?.toko;
  if (!toko) throw new Error("Pengaturan toko belum tersedia.");
  const rekening = toko.bankName && toko.bankAccountNumber && toko.bankAccountName
    ? { bank: toko.bankName, nomor: toko.bankAccountNumber, atasNama: toko.bankAccountName }
    : undefined;
  return {
    namaToko: toko.storeName, alamatToko: toko.storeAddress, whatsappToko: toko.whatsappNumber,
    jamBuka: toko.openTime, jamTutup: toko.closeTime, minimumAntar: toko.minimumDelivery,
    ambangGratisOngkir: toko.freeShippingThreshold, zona: data.flatMap(({ zona }) => zona ? [zona] : []),
    versi: toko.updatedAt.getTime(), rekening,
  };
}

export async function bacaPengantaran(): Promise<KonfigurasiCheckout> {
  return (await bacaPengaturanCheckout()).pengantaran;
}

export async function bacaPengaturanCheckout(db?: PembacaDatabase) {
  const { rekening, ...pengantaran } = await bacaPengaturan(db);
  return { pengantaran, rekening };
}

const polaJam = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const polaRupiah = z.string().regex(/^\d{1,10}$/);
const polaWhatsApp = z.string().regex(/^(?:0|\+?62)8\d{8,12}$/);

export async function simpanPengaturan(form: FormData): Promise<HasilPengaturan> {
  if (!(form instanceof FormData)) return { pesan: "Isi formulir pengaturan terlebih dahulu." };

  try {
    return await denganTransaksi(async (tx) => {
      const [lama] = await tx.select().from(storeSettings).where(eq(storeSettings.id, 1)).for("update");
      if (!lama) return { pesan: "Pengaturan toko belum tersedia." };
      const ambil = (nama: string) => {
        const nilai = form.get(nama);
        return typeof nilai === "string" ? nilai.trim() : "";
      };
      if (ambil("versi") !== String(lama.updatedAt.getTime())) {
        return { pesan: "Pengaturan sudah diubah di sesi lain. Muat ulang halaman untuk melihat data terbaru." };
      }

      const galat: Record<string, string> = {};
      const teks = (nama: string, label: string, batas: number, wajib = true) => {
        const nilai = ambil(nama);
        if ((wajib && !nilai) || nilai.length > batas || /\x00/.test(nilai)) {
          galat[nama] = `Isi ${label} dengan ${wajib ? "1 sampai " : "maksimal "}${batas} karakter.`;
        }
        return nilai;
      };
      const rupiah = (nama: string, label: string) => {
        const nilai = ambil(nama);
        const angka = Number(nilai);
        if (!polaRupiah.safeParse(nilai).success || angka > 2_147_483_647) {
          galat[nama] = `Isi ${label} dalam rupiah bulat, dari Rp 0 sampai Rp 2.147.483.647.`;
        }
        return angka;
      };

      const storeName = teks("namaToko", "nama toko", 80);
      const storeAddress = teks("alamatToko", "alamat toko", 240, false) || null;
      const whatsapp = ambil("whatsappToko").replace(/[\s()-]/g, "");
      if (ambil("whatsappToko") && !polaWhatsApp.safeParse(whatsapp).success) {
        galat.whatsappToko = "Isi nomor WhatsApp Indonesia yang diawali 08 atau +628.";
      }
      const whatsappNumber = whatsapp ? whatsapp.replace(/^(?:0|\+?62)/, "+62") : null;

      const openTime = ambil("jamBuka");
      const closeTime = ambil("jamTutup");
      if (!polaJam.safeParse(openTime).success) galat.jamBuka = "Isi jam buka toko.";
      if (!polaJam.safeParse(closeTime).success) galat.jamTutup = "Isi jam tutup toko.";
      else if (!galat.jamBuka && closeTime <= openTime) galat.jamTutup = "Jam tutup harus setelah jam buka.";
      const minimumDelivery = rupiah("minimumAntar", "minimum belanja antar");
      const freeShippingThreshold = rupiah("ambangGratisOngkir", "ambang gratis ongkir");

      const zonaLama = await tx.select({ id: deliveryZones.id, slug: deliveryZones.slug }).from(deliveryZones)
        .orderBy(asc(deliveryZones.maxKm), asc(deliveryZones.slug));
      const wilayahTerdaftar = new Map<string, { slug: string; nama: string }>();
      const zona = zonaLama.map(({ id, slug }) => {
        const name = teks(`${slug}-nama`, "nama zona", 80);
        const fee = rupiah(`${slug}-ongkir`, "tarif zona");
        const kunciKolom = `${slug}-wilayah`;
        const daftar = teks(kunciKolom, "daftar wilayah", 12000, false);
        const areas = new Map<string, string>();
        for (const baris of daftar.split(/\r?\n/)) {
          const nama = baris.trim().replace(/\s+/g, " ");
          if (!nama) continue;
          if (nama.length > 120) galat[kunciKolom] ??= "Nama wilayah maksimal 120 karakter per baris.";
          const kunci = kunciWilayah(nama);
          const asal = wilayahTerdaftar.get(kunci);
          if (asal && asal.slug !== slug) {
            galat[kunciKolom] ??= `Wilayah “${nama}” juga terdaftar di ${asal.nama || asal.slug}. Pilih satu zona untuk wilayah itu.`;
          } else wilayahTerdaftar.set(kunci, { slug, nama: name });
          if (!areas.has(kunci)) areas.set(kunci, nama);
        }
        return { id, name, fee, areas: [...areas.values()] };
      });

      const bankName = teks("bank", "nama bank", 80, false);
      const bankAccountName = teks("atasNama", "nama pemilik rekening", 100, false);
      const bankAccountNumber = ambil("nomor").replace(/\s+/g, "");
      if (bankName || bankAccountName || bankAccountNumber) {
        if (!bankName) galat.bank = "Isi nama bank.";
        if (!bankAccountName) galat.atasNama = "Isi nama pemilik rekening.";
        if (!/^\d{3,30}$/.test(bankAccountNumber) && (!bankAccountNumber || bankAccountNumber !== lama.bankAccountNumber)) {
          galat.nomor = "Isi nomor rekening dengan 3 sampai 30 angka.";
        }
      }

      if (Object.keys(galat).length) return { pesan: "Periksa kolom yang ditandai.", galat };
      const versi = Math.max(Date.now(), lama.updatedAt.getTime() + 1);
      await tx.update(storeSettings).set({
        storeName, storeAddress, whatsappNumber, openTime, closeTime, minimumDelivery, freeShippingThreshold,
        bankName: bankName || null, bankAccountNumber: bankAccountNumber || null, bankAccountName: bankAccountName || null,
        updatedAt: new Date(versi),
      }).where(eq(storeSettings.id, 1));
      for (const { id, ...pengaturanZona } of zona) {
        await tx.update(deliveryZones).set(pengaturanZona).where(eq(deliveryZones.id, id));
      }
      return { pesan: "Pengaturan toko berhasil disimpan.", versi };
    });
  } catch {
    console.error("Penyimpanan pengaturan toko gagal.");
    return { pesan: "Pengaturan belum bisa disimpan. Coba lagi." };
  }
}
