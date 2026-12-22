"use server";

import { revalidatePath } from "next/cache";
import type { HasilSimpan, JenisEtalase } from "@/lib/etalase";
import { simpanEtalase } from "@/server/admin-etalase";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export async function simpanDataEtalase(jenis: JenisEtalase, form: FormData): Promise<HasilSimpan> {
  await wajibSesiAdmin();
  if (jenis !== "produk" && jenis !== "paket" && jenis !== "voucher") return { pesan: "Pilih data yang akan disimpan." };
  const hasil = await simpanEtalase(jenis, form);
  if (hasil.ok) {
    revalidatePath(`/admin/${jenis}`);
    if (jenis !== "voucher") {
      revalidatePath("/");
      revalidatePath("/produk/[id]", "page");
      if (jenis === "produk") revalidatePath("/admin/paket");
    }
  }
  return hasil;
}
