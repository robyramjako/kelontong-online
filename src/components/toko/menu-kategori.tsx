"use client";

import { Check, ChevronDown, Menu } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { kategoriProduk } from "@/lib/produk";

export function MenuKategori({
  kategori, onKategori,
}: { kategori: string; onKategori: (nilai: string) => void }) {
  const id = useId();
  const [terbuka, setTerbuka] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);
  const pemicu = useRef<HTMLButtonElement>(null);
  const pilihan = useRef<(HTMLButtonElement | null)[]>([]);
  const fokusAwal = useRef<number | null>(null);

  useEffect(() => {
    if (!terbuka) return;
    if (fokusAwal.current !== null) {
      pilihan.current[fokusAwal.current]?.focus();
      fokusAwal.current = null;
    }
    function tutupDariLuar(event: PointerEvent) {
      if (event.target instanceof Node && !wadah.current?.contains(event.target)) setTerbuka(false);
    }
    document.addEventListener("pointerdown", tutupDariLuar);
    return () => document.removeEventListener("pointerdown", tutupDariLuar);
  }, [terbuka]);

  function tutup() {
    pemicu.current?.focus();
    setTerbuka(false);
  }

  function navigasi(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && terbuka) {
      event.preventDefault();
      tutup();
      return;
    }

    const indeks = pilihan.current.findIndex((tombol) => tombol === event.target);
    const akhir = kategoriProduk.length - 1;
    let tujuan: number;
    switch (event.key) {
      case "ArrowDown": tujuan = indeks < 0 || indeks === akhir ? 0 : indeks + 1; break;
      case "ArrowUp": tujuan = indeks <= 0 ? akhir : indeks - 1; break;
      case "Home": if (indeks < 0) return; tujuan = 0; break;
      case "End": if (indeks < 0) return; tujuan = akhir; break;
      default: return;
    }

    event.preventDefault();
    if (terbuka) pilihan.current[tujuan]?.focus();
    else {
      fokusAwal.current = tujuan;
      setTerbuka(true);
    }
  }

  return (
    <div
      ref={wadah}
      className="contents"
      onKeyDown={navigasi}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setTerbuka(false);
      }}
    >
      <button
        ref={pemicu}
        type="button"
        aria-label="Kategori produk"
        aria-expanded={terbuka}
        aria-controls={id}
        onClick={() => {
          if (!terbuka) fokusAwal.current = Math.max(0, kategoriProduk.findIndex((pilihan) => pilihan.id === kategori));
          setTerbuka(!terbuka);
        }}
        className="header-toko__kategori header-toko__pemicu-kategori flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-kontrol border border-brand-400 bg-brand-800 px-3 text-sm font-semibold hover:bg-brand-700"
      >
        <Menu aria-hidden="true" className="size-5 shrink-0 md:size-4" />
        <span aria-hidden="true" className="inline">Kategori</span>
        <ChevronDown aria-hidden="true" className={`hidden size-4 md:inline ${terbuka ? "rotate-180" : ""}`} />
      </button>
      <ul
        id={id}
        hidden={!terbuka}
        className="menu-kategori__daftar w-full rounded-kartu border border-garis bg-permukaan p-1.5 text-utama shadow-lg"
      >
        {kategoriProduk.map(({ id, nama }, indeks) => (
          <li key={id}>
            <button
              ref={(tombol) => { pilihan.current[indeks] = tombol; }}
              type="button"
              aria-pressed={kategori === id}
              onClick={() => {
                tutup();
                onKategori(id);
              }}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-kontrol px-3 text-left text-sm hover:bg-brand-50 aria-pressed:bg-brand-100 aria-pressed:font-bold aria-pressed:text-brand-900"
            >
              {id ? nama : "Semua kategori"}
              {kategori === id && <Check aria-hidden="true" className="size-4 shrink-0" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
