import Link from "next/link";
import { Kartu } from "@/components/ui/dasar";

export default function DataAdminTidakDitemukan() {
  return (
    <Kartu className="max-w-xl">
      <h1 className="mb-2 font-bold text-brand-900">Data admin tidak ditemukan</h1>
      <p className="mb-3 text-sekunder">Periksa tautan atau kembali ke daftar pesanan.</p>
      <Link href="/admin" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">Kembali ke daftar pesanan</Link>
    </Kartu>
  );
}
