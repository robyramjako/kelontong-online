"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { HasilFormPembeli } from "@/lib/akun-pembeli";
import type { HasilPermintaanReset, HasilResetSandi } from "@/lib/reset-pembeli";
import { daftarAkun, keluarAkun, masukAkun, mintaTautanReset, simpanAlamatPembeli, simpanNamaPembeli, ubahSandiDenganSandiLama, wajibPembeli } from "@/server/akun-pembeli";

export async function daftarPembeli(_awal: HasilFormPembeli, form: FormData): Promise<HasilFormPembeli> {
  const hasil = await daftarAkun(form);
  if (!hasil.ok) return hasil;
  redirect("/masuk?daftar=1");
}

export async function masukPembeli(_awal: HasilFormPembeli, form: FormData): Promise<HasilFormPembeli> {
  const hasil = await masukAkun(form);
  if (!hasil.ok) return hasil;
  redirect("/akun");
}

export async function keluarPembeli() {
  await keluarAkun();
  redirect("/masuk");
}

export async function ubahAlamat(_awal: HasilFormPembeli, form: FormData): Promise<HasilFormPembeli> {
  const { firebaseUid } = await wajibPembeli();
  return simpanAlamatPembeli(firebaseUid, form);
}

export async function kirimPermintaanReset(_awal: HasilPermintaanReset, form: FormData): Promise<HasilPermintaanReset> {
  return mintaTautanReset(form);
}

export async function ubahNamaPembeli(_awal: HasilFormPembeli, form: FormData): Promise<HasilFormPembeli> {
  const { firebaseUid } = await wajibPembeli();
  const hasil = await simpanNamaPembeli(firebaseUid, form);
  if (hasil.ok) revalidatePath("/akun");
  return hasil;
}

export async function gantiSandiPembeli(_awal: HasilResetSandi, form: FormData): Promise<HasilResetSandi> {
  const akun = await wajibPembeli();
  const hasil = await ubahSandiDenganSandiLama(akun, form);
  if (!hasil.ok) return hasil;
  redirect("/masuk?reset=1");
}
