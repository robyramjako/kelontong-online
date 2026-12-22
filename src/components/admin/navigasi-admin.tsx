"use client";

import { BookOpen, ChartNoAxesColumn, ClipboardList, LogOut, Menu, Package, Settings, ShoppingBag, TicketPercent } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { keluarAdmin } from "@/app/admin/aksi";

const menu = [
  { nama: "Pesanan", href: "/admin", Ikon: ClipboardList },
  { nama: "Produk", href: "/admin/produk", Ikon: Package },
  { nama: "Paket", href: "/admin/paket", Ikon: ShoppingBag },
  { nama: "Voucher", href: "/admin/voucher", Ikon: TicketPercent },
  { nama: "Laporan", href: "/admin/laporan", Ikon: ChartNoAxesColumn },
  { nama: "Pengaturan", href: "/admin/pengaturan", Ikon: Settings },
  { nama: "Panduan", href: "/admin/panduan", Ikon: BookOpen },
];
const fokus = "focus-visible:outline-madu";

function DaftarMenu({ ringkas = false }: { ringkas?: boolean }) {
  const tautan = ringkas ? [menu[0], menu[1], menu[6]] : menu;
  const pathname = usePathname();
  return tautan.map(({ nama, href, Ikon }) => {
    const aktif = pathname === href || (href === "/admin" && pathname.startsWith("/admin/pesanan/"));
    return (
    <Link key={href} href={href} prefetch={false} aria-current={pathname === href ? "page" : aktif ? "location" : undefined}
      className={`flex min-h-11 min-w-0 items-center gap-1.5 rounded-kontrol px-1.5 py-2 sm:px-3 ${fokus} ${aktif ? "bg-brand-200 font-bold text-brand-900" : "bg-brand-800 text-brand-50 hover:bg-brand-700 lg:bg-transparent"}`}>
      <Ikon aria-hidden="true" className="size-4 shrink-0" />{nama}
    </Link>
    );
  });
}

function TombolKeluar() {
  return (
    <form action={keluarAdmin}>
      <button type="submit" className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-kontrol px-3 py-2 text-brand-100 hover:bg-brand-800 ${fokus}`}>
        <LogOut aria-hidden="true" className="size-4" />Keluar
      </button>
    </form>
  );
}

export function NavigasiAdmin() {
  return (
    <header className="relative bg-brand-900 px-(--sela-bingkai) pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-3 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:self-start lg:p-4 lg:pt-6">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2 lg:mb-6 lg:block">
        <Link href="/admin" className={`inline-flex min-h-11 items-center gap-2 rounded-kontrol text-lg leading-tight font-bold lg:text-base ${fokus}`}>
          <ShoppingBag aria-hidden="true" className="size-5 shrink-0 text-madu" />
          Kelontong Online
        </Link>
        <span className="rounded-kontrol bg-madu px-2 py-1 text-xs font-bold text-teks-madu lg:mt-2 lg:block lg:bg-transparent lg:px-0 lg:font-normal lg:text-brand-200">Admin toko</span>
      </div>
      <nav aria-label="Navigasi utama admin" className="hidden min-h-0 flex-1 content-start gap-1 overflow-y-auto p-1 lg:grid"><DaftarMenu /></nav>
      <div className="hidden shrink-0 border-t border-brand-700 pt-3 lg:block"><TombolKeluar /></div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 lg:hidden">
        <nav aria-label="Akses cepat admin" className="grid grid-cols-3 gap-1.5 text-xs font-semibold sm:text-sm"><DaftarMenu ringkas /></nav>
        <details className="group"
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !event.currentTarget.open) return;
            event.preventDefault();
            event.currentTarget.querySelector("summary")?.focus();
            event.currentTarget.open = false;
          }}>
          <summary aria-label="Menu admin lainnya" className={`grid size-11 cursor-pointer list-none place-items-center rounded-kontrol bg-brand-800 group-open:bg-brand-700 [&::-webkit-details-marker]:hidden ${fokus}`}><Menu aria-hidden="true" className="size-5" /></summary>
          <nav aria-label="Semua menu admin" className="absolute inset-x-4 z-10 mt-2 hidden max-h-[min(65dvh,calc(100dvh-9rem))] overflow-y-auto gap-1 group-open:grid rounded-kartu bg-brand-900 p-3 shadow-kartu"><DaftarMenu /><TombolKeluar /></nav>
        </details>
      </div>
    </header>
  );
}
