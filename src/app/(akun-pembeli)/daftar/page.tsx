import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormMasuk } from "@/components/akun/form-masuk";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import { ambilPembeli } from "@/server/akun-pembeli";

export const metadata: Metadata = { title: "Daftar akun pembeli" };

export default async function HalamanDaftar() {
  if (await ambilPembeli()) redirect("/akun");
  return <BingkaiToko halaman="daftar"><FormMasuk daftar /></BingkaiToko>;
}
