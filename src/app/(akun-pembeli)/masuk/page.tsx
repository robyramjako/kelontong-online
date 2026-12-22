import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormMasuk } from "@/components/akun/form-masuk";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import { ambilPembeli } from "@/server/akun-pembeli";

export const metadata: Metadata = { title: "Masuk sebagai pembeli" };

export default async function HalamanMasuk({ searchParams }: PageProps<"/masuk">) {
  if (await ambilPembeli()) redirect("/akun");
  const query = await searchParams;
  return <BingkaiToko halaman="masuk"><FormMasuk sesudahDaftar={query.daftar === "1"} sesudahReset={query.reset === "1"} /></BingkaiToko>;
}
