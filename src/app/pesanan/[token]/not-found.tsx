import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { Kartu } from "@/components/ui/dasar";
import { LangkahBelanja } from "@/components/toko/langkah-belanja";

export default function PesananTidakDitemukan() {
  return (
    <>
      <LangkahBelanja aktif="Status" />
      <Kartu className="pesan-belanja mt-5">
        <CircleAlert aria-hidden="true" className="mb-3 size-9 text-peringatan" />
        <h1 className="mb-2 font-bold text-brand-900">Pesanan tidak ditemukan</h1>
        <p className="mb-4 text-sekunder">Periksa kembali tautan status pesanan. Anda juga bisa kembali ke katalog untuk mulai belanja.</p>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-kontrol bg-brand-600 px-4 font-semibold text-white hover:bg-brand-700">Lihat katalog</Link>
      </Kartu>
    </>
  );
}
