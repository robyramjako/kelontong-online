import type { Metadata } from "next";
import { FormPengaturan } from "@/components/admin/form-pengaturan";
import { bacaPengaturan } from "@/server/pengaturan-toko";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default async function PengaturanPage() {
  await wajibSesiAdmin();
  return (
    <>
      <h1 className="mb-4 font-bold text-brand-900">Pengaturan toko</h1>
      <FormPengaturan awal={await bacaPengaturan()} />
    </>
  );
}
