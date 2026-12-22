import "server-only";
import { batasi, hapusUpaya, sumberPermintaan } from "./batas-laju";
import { and, eq, isNull } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { customers, deliveryZones, orders } from "@/db/schema";
import type { AlamatPembeli, DataPembeli, HasilFormPembeli } from "@/lib/akun-pembeli";
import { polaIdPesanan } from "@/lib/pesanan";
import { kunciWilayah } from "@/lib/pengaturan-toko";
import type { HasilPermintaanReset, HasilResetSandi } from "@/lib/reset-pembeli";
import { autentikasiFirebase, kodeFirebase, kirimEmailResetFirebase, perbaruiSandiFirebase, verifikasiFirebase } from "./firebase-pembeli";
import { bukaDatabase, denganTransaksi } from "./neon";
import { bacaPengantaran } from "./pengaturan-toko";

export type AkunPembeli = { customerId: string; firebaseUid: string; profil: DataPembeli };

const namaCookie = "kelontong_firebase_pembeli";
const durasiKunci = 15 * 60_000;
const durasiReset = 30 * 60_000;
const pesanSandi = "Gunakan minimal 15 karakter dengan panjang maksimal 72 byte.";
const sandiValid = (sandi: string) => sandi.length >= 15 && Buffer.byteLength(sandi) <= 72;
const galatMasuk = "Belum bisa masuk. Periksa email dan kata sandi, atau coba lagi nanti.";
const galatDaftar = "Pendaftaran belum bisa diproses. Coba lagi nanti.";

async function batasiAkun(kunci: string, batas: number, durasi: number) {
  try {
    return await batasi(kunci, batas, durasi);
  } catch {
    return false;
  }
}

function teks(form: FormData, kolom: string) {
  const nilai = form.get(kolom);
  return typeof nilai === "string" ? nilai : "";
}

function emailNormal(form: FormData) {
  return teks(form, "email").trim().toLowerCase();
}

function emailValid(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function cariPelanggan(uid: string) {
  const [akun] = await bukaDatabase().select().from(customers).where(eq(customers.firebaseUid, uid)).limit(1);
  return akun;
}

async function tautkanPelangganLama(uid: string, email: string) {
  if (!polaIdPesanan.test(uid)) return undefined;
  // UID harus berasal dari impor Firebase tepercaya dengan legacy_account_id yang sama.
  return denganTransaksi(async (tx) => {
    const [akun] = await tx.update(customers).set({ firebaseUid: uid, updatedAt: new Date() })
      .where(and(eq(customers.legacyAccountId, uid), eq(customers.email, email), isNull(customers.firebaseUid)))
      .returning();
    if (akun) await tx.update(orders).set({ customerFirebaseUid: uid })
      .where(and(eq(orders.customerId, akun.id), isNull(orders.customerFirebaseUid)));
    return akun;
  });
}

export const ambilPembeli = cache(async (): Promise<AkunPembeli | null> => {
  const token = (await cookies()).get(namaCookie)?.value;
  if (!token) return null;
  const identitas = await verifikasiFirebase(token);
  if (!identitas) return null;

  const akun = await cariPelanggan(identitas.uid);
  if (!akun) return null;
  return {
    customerId: akun.id, firebaseUid: identitas.uid,
    profil: {
      nama: akun.name, telepon: akun.phone, email: identitas.email,
      alamatTersimpan: akun.areaName && akun.address ? { wilayah: akun.areaName, alamat: akun.address } : null,
    },
  };
});

export async function wajibPembeli() {
  const akun = await ambilPembeli();
  if (!akun) redirect("/masuk");
  return akun;
}

async function mulaiSesi(idToken: string, detik: number) {
  const [jar, request] = await Promise.all([cookies(), headers()]);
  const lokal = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(request.get("host") ?? "");
  jar.set(namaCookie, idToken, {
    httpOnly: true, sameSite: "lax", secure: !lokal || request.get("x-forwarded-proto") === "https",
    path: "/", maxAge: detik,
  });
  jar.delete("kelontong_pembeli");
}

export async function daftarAkun(form: FormData): Promise<HasilFormPembeli> {
  const nama = teks(form, "nama").trim();
  const telepon = teks(form, "telepon").trim();
  const email = emailNormal(form);
  const sandi = teks(form, "sandi");
  const galat: NonNullable<HasilFormPembeli["galat"]> = {};
  if (nama.length < 2 || nama.length > 60) galat.nama = "Isi nama dengan 2 sampai 60 karakter.";
  if (!/^08\d{8,12}$/.test(telepon)) galat.telepon = "Isi nomor HP yang diawali 08 dan terdiri dari 10 sampai 14 angka.";
  if (!emailValid(email)) galat.email = "Isi email dengan format yang valid.";
  if (!sandiValid(sandi)) galat.sandi = pesanSandi;
  if (Object.keys(galat).length) return { galat };

  if (!await batasiAkun("daftar:ip:" + sumberPermintaan(await headers()), 15, 60_000) || !await batasiAkun("daftar:" + email, 5, durasiKunci)) return { pesan: galatDaftar };
  try {
    let kredensial;
    try {
      kredensial = await autentikasiFirebase("signUp", email, sandi);
    } catch (error) {
      if (kodeFirebase(error) !== "EMAIL_EXISTS") throw error;
      if (!await batasiAkun("masuk:" + email, 5, durasiKunci)) return { ok: true };
      // Percobaan ulang melengkapi profil bila Firebase sudah membuat akun sebelum Neon gagal.
      kredensial = await autentikasiFirebase("signInWithPassword", email, sandi).catch(() => null);
      if (!kredensial) return { ok: true };
    }

    if (await cariPelanggan(kredensial.localId) || await tautkanPelangganLama(kredensial.localId, kredensial.email)) {
      return { ok: true };
    }
    const [dibuat] = await bukaDatabase().insert(customers)
      .values({ firebaseUid: kredensial.localId, email: kredensial.email, name: nama, phone: telepon })
      .onConflictDoNothing().returning({ id: customers.id });
    if (!dibuat && !await cariPelanggan(kredensial.localId)) {
      return { pesan: galatDaftar };
    }
    return { ok: true };
  } catch {
    return { pesan: galatDaftar };
  }
}

export async function masukAkun(form: FormData): Promise<HasilFormPembeli> {
  const email = emailNormal(form);
  const sandi = teks(form, "sandi");
  if (!emailValid(email) || !sandi || sandi.length > 4096) return { pesan: galatMasuk };
  const kunci = "masuk:" + email;
  if (!await batasiAkun("masuk:ip:" + sumberPermintaan(await headers()), 30, 60_000) || !await batasiAkun(kunci, 5, durasiKunci)) return { pesan: galatMasuk };

  try {
    const sesi = await autentikasiFirebase("signInWithPassword", email, sandi);
    const identitas = await verifikasiFirebase(sesi.idToken);
    if (!identitas) return { pesan: galatMasuk };
    const akun = await cariPelanggan(identitas.uid) ?? await tautkanPelangganLama(identitas.uid, identitas.email);
    if (!akun) return { pesan: "Profil belum lengkap. Buka halaman Daftar dan isi profil dengan akun yang sama." };
    await hapusUpaya(kunci);
    await mulaiSesi(sesi.idToken, sesi.expiresIn);
    return { ok: true };
  } catch {
    return { pesan: galatMasuk };
  }
}

export async function keluarAkun() {
  const jar = await cookies();
  jar.delete(namaCookie);
  jar.delete("kelontong_pembeli");
}

export async function simpanAlamatPembeli(firebaseUid: string, form: FormData): Promise<HasilFormPembeli> {
  const wilayah = teks(form, "wilayah").trim();
  const alamat = teks(form, "alamat").trim();
  let alamatTersimpan: AlamatPembeli | null = null;
  let zoneId: string | null = null;
  const db = bukaDatabase();
  if (wilayah || alamat) {
    const { zona } = await bacaPengantaran();
    const galat: NonNullable<HasilFormPembeli["galat"]> = {};
    const pilihan = zona.find((z) => z.wilayah.some((w) => kunciWilayah(w) === kunciWilayah(wilayah)));
    const tersedia = pilihan?.wilayah.find((w) => kunciWilayah(w) === kunciWilayah(wilayah));
    if (!pilihan || !tersedia) galat.wilayah = "Pilih wilayah pengantaran yang tersedia.";
    if (alamat.length < 10 || alamat.length > 200) galat.alamat = "Isi alamat lengkap dengan 10 sampai 200 karakter.";
    if (!pilihan || !tersedia || galat.alamat) return { galat };
    const [baris] = await db.select({ id: deliveryZones.id }).from(deliveryZones).where(eq(deliveryZones.slug, pilihan.id));
    if (!baris) return { galat: { wilayah: "Wilayah pengantaran sudah berubah. Pilih wilayah lagi." } };
    zoneId = baris.id;
    alamatTersimpan = { wilayah: tersedia, alamat };
  }
  const [akun] = await db.update(customers).set({
    zoneId, areaName: alamatTersimpan?.wilayah ?? null, address: alamatTersimpan?.alamat ?? null, updatedAt: new Date(),
  }).where(eq(customers.firebaseUid, firebaseUid)).returning({ id: customers.id });
  return akun ? { ok: true, pesan: alamatTersimpan ? "Alamat tersimpan." : "Alamat dihapus dari akun." }
    : { pesan: "Alamat belum bisa disimpan. Masuk kembali dan coba lagi." };
}

export async function mintaTautanReset(form: FormData): Promise<HasilPermintaanReset> {
  const email = emailNormal(form);
  if (!emailValid(email)) return { emailGalat: "Isi email dengan format yang valid." };
  const selesai = { selesai: true } as const;
  const ip = sumberPermintaan(await headers());
  if (!await batasiAkun("reset:semua", 60, durasiReset)
    || !await batasiAkun("reset:ip:" + ip, 10, durasiReset)
    || !await batasiAkun("reset:email:" + email, 3, durasiReset)) return selesai;
  try {
    await kirimEmailResetFirebase(email);
  } catch {
    // Respons pembeli sama untuk email yang ada, tidak ada, atau sedang dibatasi.
  }
  return selesai;
}

export async function simpanNamaPembeli(firebaseUid: string, form: FormData): Promise<HasilFormPembeli> {
  const nama = teks(form, "nama").trim();
  if (nama.length < 2 || nama.length > 60) return { galat: { nama: "Isi nama dengan 2 sampai 60 karakter." } };
  const [akun] = await bukaDatabase().update(customers).set({ name: nama, updatedAt: new Date() })
    .where(eq(customers.firebaseUid, firebaseUid)).returning({ id: customers.id });
  return akun ? { ok: true, pesan: "Nama berhasil disimpan." } : { pesan: "Nama belum bisa disimpan. Coba lagi." };
}

export async function ubahSandiDenganSandiLama(akun: AkunPembeli, form: FormData): Promise<HasilResetSandi> {
  const lama = teks(form, "lama");
  const sandi = teks(form, "sandi");
  const konfirmasi = teks(form, "konfirmasi");
  const gagal = { pesan: "Kata sandi belum bisa diubah. Periksa kata sandi lama atau coba lagi nanti." };
  if (!sandiValid(sandi)) return { sandi: pesanSandi };
  if (sandi === lama) return { sandi: "Pilih kata sandi yang berbeda dari kata sandi lama." };
  if (sandi !== konfirmasi) return { konfirmasi: "Ketik ulang kata sandi baru yang sama." };
  if (!lama || lama.length > 4096 || !await batasiAkun("ganti-sandi:" + akun.firebaseUid, 5, durasiKunci)) return gagal;
  try {
    const sesi = await autentikasiFirebase("signInWithPassword", akun.profil.email, lama);
    if (sesi.localId !== akun.firebaseUid) return gagal;
    await perbaruiSandiFirebase(sesi.idToken, sandi);
    await keluarAkun();
    await hapusUpaya("ganti-sandi:" + akun.firebaseUid).catch(() => undefined);
    return { ok: true };
  } catch {
    return gagal;
  }
}
