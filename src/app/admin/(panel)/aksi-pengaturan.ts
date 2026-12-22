"use server";

import { revalidatePath } from "next/cache";
import { simpanPengaturan } from "@/server/pengaturan-toko";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export async function simpanPengaturanToko(form: FormData) {
  await wajibSesiAdmin();
  const hasil = await simpanPengaturan(form);
  if (hasil.versi !== undefined) {
    revalidatePath("/checkout");
    revalidatePath("/faq");
  }
  return hasil;
}
