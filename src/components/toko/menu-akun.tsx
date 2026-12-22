"use client";

import { ChevronDown, LogOut, MapPin, ReceiptText, UserRound } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { keluarPembeli } from "@/app/(akun-pembeli)/aksi";
import { Dialog } from "@/components/ui/dialog";
import { Tombol } from "@/components/ui/dasar";

const tautan = [
  { label: "Akun Saya", href: "/akun", Ikon: UserRound },
  { label: "Pesanan Saya", href: "/akun?bagian=pesanan", Ikon: ReceiptText },
  { label: "Alamat Tersimpan", href: "/akun?bagian=alamat", Ikon: MapPin },
];

export function MenuAkun({ nama }: { nama: string | null | undefined }) {
  const detail = useRef<HTMLDetailsElement>(null);
  const tutup = () => { if (detail.current) detail.current.open = false; };
  if (nama === undefined) return (
    <div aria-hidden="true" className="header-toko__akun flex min-h-11 items-center justify-end">
      <div className="h-9 w-full rounded-kontrol border border-brand-400 bg-brand-800" />
    </div>
  );
  if (nama === null) return (
    <nav aria-label="Akun pembeli" className="header-toko__akun flex items-center justify-end gap-0.5 sm:gap-2">
      <Link href="/masuk" className="inline-flex min-h-11 items-center rounded-kontrol border border-brand-400 px-1 text-xs font-semibold hover:bg-brand-800 sm:px-3 sm:text-sm">Masuk</Link>
      <Link href="/daftar" className="inline-flex min-h-11 items-center rounded-kontrol bg-brand-100 px-1 text-xs font-bold text-brand-900 hover:bg-brand-200 sm:px-3 sm:text-sm">Daftar</Link>
    </nav>
  );
  const namaPendek = nama.split(/\s+/)[0];
  return (
    <details ref={detail} className="header-toko__akun group min-w-0"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
        tutup();
        event.currentTarget.querySelector("summary")?.focus();
      }}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-end gap-1 rounded-kontrol px-1 text-xs font-semibold sm:px-2 sm:text-sm [&::-webkit-details-marker]:hidden">
        <UserRound aria-hidden="true" className="size-5 shrink-0 text-brand-200" />
        <span className="line-clamp-2 min-w-0 leading-tight wrap-anywhere" title={nama}>Hi, <span className="md:hidden">{namaPendek}</span><span className="hidden md:inline">{nama}</span></span>
        <span className="sr-only">, menu akun</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <nav aria-label="Menu akun pembeli" className="menu-akun__daftar rounded-kartu border border-garis bg-permukaan p-2 text-brand-900 shadow-lg">
        {tautan.map(({ label, href, Ikon }) => (
          <Link href={href} key={href} onClick={tutup} className="flex min-h-11 items-center gap-2 rounded-kontrol px-2 font-semibold hover:bg-brand-50">
            <Ikon aria-hidden="true" className="size-4 shrink-0" />{label}
          </Link>
        ))}
        <KonfirmasiKeluarPembeli />
      </nav>
    </details>
  );
}


export function KonfirmasiKeluarPembeli() {
  return (
    <Dialog judul="Keluar dari akun?" deskripsi="Masuk kembali untuk membuka data diri dan riwayat pesanan akun."
      pemicu={<Tombol varian="sekunder" className="mt-1 w-full justify-start"><LogOut aria-hidden="true" className="size-4" />Keluar</Tombol>}>
      <form action={keluarPembeli}><Tombol type="submit">Ya, keluar</Tombol></form>
    </Dialog>
  );
}
