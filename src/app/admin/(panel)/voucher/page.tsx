import type { Metadata } from "next";
import { DaftarEtalase } from "@/components/admin/daftar-etalase";
import { voucherAdmin } from "@/server/admin-etalase";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Voucher" };

async function muatVoucher() {
  await wajibSesiAdmin();
  const voucher = await voucherAdmin();
  return { voucher, waktu: Date.now() };
}

export default async function AdminEtalasePage() {
  const data = await muatVoucher();
  return <DaftarEtalase jenis="voucher" {...data} />;
}
