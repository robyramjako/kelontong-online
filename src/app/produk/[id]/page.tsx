import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetailProduk } from "@/components/katalog/detail-produk";
import { cariProduk, daftarProduk } from "@/server/produk";

export const metadata: Metadata = { title: "Detail produk | Kelontong Online", robots: { index: false, follow: true } };

export default async function DetailProdukPage({ params }: PageProps<"/produk/[id]">) {
  const { id } = await params;
  const produk = await cariProduk(id);
  if (!produk) notFound();
  const serupa = (await daftarProduk("", produk.kategori)).filter((item) => item.id !== produk.id).slice(0, 6);
  return <DetailProduk key={produk.id} produk={produk} serupa={serupa} />;
}
