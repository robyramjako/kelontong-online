import type { Metadata } from "next";
import { Checkout } from "@/components/checkout/checkout";
import { connection } from "next/server";
import { ambilPembeli } from "@/server/akun-pembeli";
import { bacaPengaturanCheckout } from "@/server/pengaturan-toko";
import "../katalog.css";

export const metadata: Metadata = {
  title: "Checkout | Kelontong Online",
  robots: { index: false, follow: true },
};

export default async function HalamanCheckout() {
  await connection();
  const [{ pengantaran: awal }, akun] = await Promise.all([bacaPengaturanCheckout(), ambilPembeli()]);
  const profil = akun?.profil;
  return <Checkout awal={awal} profil={profil ? { nama: profil.nama, telepon: profil.telepon, alamatTersimpan: profil.alamatTersimpan } : undefined} />;
}
