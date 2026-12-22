import Link from "next/link";
import { Kartu } from "@/components/ui/dasar";

export default function ProdukTidakDitemukan() {
  return (
    <Kartu className="max-w-xl">
      <h1 className="mb-2 font-bold text-brand-900">Produk tidak ditemukan</h1>
      <p className="mb-3 text-sekunder">Periksa kembali tautannya atau pilih barang lain di katalog.</p>
      <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">Lihat katalog</Link>
    </Kartu>
  );
}
