"use client";

import Link from "next/link";
import { Kartu, Tombol } from "@/components/ui/dasar";

export default function GalatHalaman({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-3xl py-6">
      <Kartu>
        <h1 className="mb-2 font-bold text-brand-900">Halaman belum bisa dimuat</h1>
        <p role="alert" className="mb-3 text-sekunder">Coba muat ulang halaman ini.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Tombol onClick={retry}>Coba lagi</Tombol>
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">Kembali ke katalog</Link>
        </div>
      </Kartu>
    </main>
  );
}
