import type { Metadata } from "next";
import { FormPermintaanReset } from "@/components/akun/form-reset-pembeli";
import { BingkaiToko } from "@/components/toko/bingkai-toko";

export const metadata: Metadata = { title: "Lupa kata sandi pembeli" };

export default function HalamanLupaKataSandi() {
  return <BingkaiToko halaman="lupa-kata-sandi"><FormPermintaanReset /></BingkaiToko>;
}
