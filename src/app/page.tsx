import type { Metadata } from "next";
import { Katalog } from "@/components/katalog/katalog";
import "./katalog.css";

const judul = "Kelontong Online | Belanja Kebutuhan Harian, Diantar atau Ambil di Toko";
const deskripsi = "Pesan gula, minyak, telur, dan sembako dari warung sekitar. Pilih diantar kurir toko atau ambil sendiri.";

export const metadata: Metadata = {
  title: judul,
  description: deskripsi,
  openGraph: { title: judul, description: deskripsi },
};

function nilaiPertama(nilai: string | string[] | undefined) {
  return (Array.isArray(nilai) ? nilai[0] : nilai) ?? "";
}

export default async function HalamanKatalog({ searchParams }: PageProps<"/">) {
  const parameter = await searchParams;

  return (
    <Katalog
      qAwal={nilaiPertama(parameter.q)}
      kategoriAwal={nilaiPertama(parameter.kategori).trim().toLowerCase()}
      demoGalat={process.env.NODE_ENV === "development" && nilaiPertama(parameter.demo) === "galat"}
    />
  );
}
