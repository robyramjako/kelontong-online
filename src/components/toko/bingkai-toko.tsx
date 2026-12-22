"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FooterToko, HeaderToko, NavigasiPonsel, type HalamanToko } from "./navigasi";
import { useKeranjang } from "@/lib/keranjang";

export function BingkaiToko({ children, halaman }: { children: ReactNode; halaman: Exclude<HalamanToko, "katalog" | "keranjang" | "checkout"> }) {
  const { jumlah } = useKeranjang();
  const router = useRouter();
  const [kataKunci, setKataKunci] = useState("");
  const [waktu, setWaktu] = useState<number | null>(null);
  const cari = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const mulai = window.setTimeout(() => setWaktu(Date.now()), 0);
    const timer = window.setInterval(() => setWaktu(Date.now()), 30_000);
    return () => {
      window.clearTimeout(mulai);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="etalase">
      <HeaderToko halaman={halaman} jumlah={jumlah} waktu={waktu} kataKunci={kataKunci} kategori=""
        inputRef={cari} onCari={setKataKunci}
        onKategori={(kategori) => {
          const query = new URLSearchParams();
          if (kategori) query.set("kategori", kategori);
          if (kataKunci.trim()) query.set("q", kataKunci.trim());
          router.push(query.size ? `/?${query}` : "/");
        }} />
      <main id={halaman} tabIndex={-1} className="bingkai-toko flex-1 pt-3.5 pb-10 md:pt-[1.125rem]">
        {children}
      </main>
      <FooterToko />
      <NavigasiPonsel halaman={halaman} jumlah={jumlah} />
    </div>
  );
}
