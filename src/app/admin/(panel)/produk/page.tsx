import type { Metadata } from "next";
import { DaftarEtalase } from "@/components/admin/daftar-etalase";
import { produkAdmin } from "@/server/admin-etalase";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Produk dan stok" };

export default async function AdminEtalasePage() {
  await wajibSesiAdmin();
  const data = await produkAdmin();
  return <DaftarEtalase jenis="produk" produk={data} />;
}
