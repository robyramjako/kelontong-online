import type { Metadata } from "next";
import { DaftarEtalase } from "@/components/admin/daftar-etalase";
import { paketAdmin } from "@/server/admin-etalase";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Paket sembako" };

export default async function AdminEtalasePage() {
  await wajibSesiAdmin();
  const data = await paketAdmin();
  return <DaftarEtalase jenis="paket" paket={data.paket} produk={data.produk} />;
}
