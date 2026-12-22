"use client";

import { ChevronDown, Clock3, List, MapPin, ReceiptText, Search, ShoppingBag, ShoppingCart, Store, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore, type MouseEvent, type RefObject } from "react";
import { jadwalToko, type KonfigurasiCheckout } from "@/lib/checkout";
import { pilihCaraTerimaToko, useCaraTerimaToko } from "@/lib/cara-terima-toko";
import { useAkunPembeli } from "@/lib/use-akun-pembeli";
import { usePengantaran } from "@/lib/use-pengantaran";
import { MenuAkun } from "./menu-akun";
import { MenuKategori } from "./menu-kategori";

export type HalamanToko = "katalog" | "keranjang" | "checkout" | "pesanan" | "faq" | "produk" | "akun" | "masuk" | "daftar" | "lupa-kata-sandi" | "reset-kata-sandi";

type HeaderProps = {
  jumlah: number;
  waktu: number | null;
  kataKunci: string;
  kategori: string;
  onCari: (nilai: string) => void;
  onKategori: (nilai: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  halaman?: HalamanToko;
  pengaturanCheckout?: KonfigurasiCheckout;
};

function JumlahKeranjang({ jumlah }: { jumlah: number }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-madu text-xs leading-none font-bold text-teks-madu">
      {jumlah}<span className="sr-only"> baris barang</span>
    </span>
  );
}

export function HeaderToko({
  jumlah, waktu, kataKunci, kategori, onCari, onKategori, inputRef, halaman = "katalog", pengaturanCheckout,
}: HeaderProps) {
  const pengantaranPublik = usePengantaran();
  const pengantaran = pengaturanCheckout ?? pengantaranPublik;
  const akun = useAkunPembeli();
  const cara = useCaraTerimaToko();
  const ref = useRef<HTMLElement>(null);
  const buka = pengantaran && waktu !== null ? !jadwalToko(waktu, pengantaran).tutup : null;
  const jamBuka = pengantaran?.jamBuka.replace(":", ".");
  const jamTutup = pengantaran?.jamTutup.replace(":", ".");
  const jam = !pengantaran ? "Jam buka toko" : buka === false ? `Tutup · Buka ${jamBuka} WIB` : `Buka ${jamBuka}–${jamTutup} WIB`;

  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    const html = document.documentElement;
    const ukur = () => html.style.setProperty("--tinggi-header", `${Math.ceil(header.getBoundingClientRect().height)}px`);
    const pengamat = new ResizeObserver(ukur);
    ukur();
    pengamat.observe(header);
    return () => { pengamat.disconnect(); html.style.removeProperty("--tinggi-header"); };
  }, []);

  function bukaPenawaran(event: MouseEvent<HTMLAnchorElement>) {
    if (halaman !== "katalog" || !window.location.search || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.location.assign(event.currentTarget.href);
  }

  return (
    <header ref={ref} className="header-toko sticky top-0 z-30 bg-brand-900 text-white">
      <a href={halaman === "katalog" ? "#konten-toko" : `#${halaman}`} className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-10 focus:rounded-kontrol focus:bg-permukaan focus:px-4 focus:py-2 focus:text-brand-900">
        Langsung ke konten
      </a>
      <div className="header-toko__info border-b border-brand-700 bg-brand-800">
        <div className="bingkai-toko grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 text-xs text-brand-50 sm:gap-x-4">
          <div className="grid items-center gap-x-3 gap-y-0.5 py-1 sm:flex sm:flex-wrap">
            <p role="status" className="flex items-center gap-1.5 font-semibold"><Clock3 aria-hidden="true" className="size-4" />{jam}</p>
            <span className="sm:hidden">Kurir toko atau ambil sendiri</span>
            <span className="hidden sm:inline">Diantar kurir toko atau ambil sendiri</span>
          </div>
          <nav aria-label="Penawaran toko" className="flex flex-wrap justify-end gap-x-3 font-semibold">
            <Link href="/#promo" onClick={bukaPenawaran} className="inline-flex min-h-8 items-center hover:underline">Promo</Link>
            <Link href="/#paket-sembako" onClick={bukaPenawaran} className="inline-flex min-h-8 items-center hover:underline">Paket Sembako</Link>
          </nav>
        </div>
      </div>
      <div className="header-toko__isi bingkai-toko">
        <Link href="/" aria-label={`Beranda ${pengantaran?.namaToko ?? "Kelontong Online"}`} className="header-toko__logo flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm font-bold leading-tight">
          <ShoppingBag aria-hidden="true" className="size-5 shrink-0 text-madu md:size-6" />
          <span className="hidden min-w-0 break-words md:inline">{pengantaran?.namaToko ?? "Kelontong Online"}</span>
        </Link>
        <MenuKategori kategori={kategori} onKategori={onKategori} />
        <form role="search" action="/" className="header-toko__pencarian relative min-w-0 text-utama" onSubmit={halaman === "katalog" ? (event) => event.preventDefault() : undefined}>
          <label htmlFor="cari-produk" className="sr-only">Cari produk berdasarkan nama</label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-brand-700" />
          <input id="cari-produk" name="q" ref={inputRef} value={kataKunci} onChange={(event) => onCari(event.target.value)}
            type="search" autoComplete="off" placeholder="Cari produk…" className="min-h-11 w-full rounded-kontrol bg-permukaan pl-10 placeholder:text-sekunder" />
          {kataKunci && <button type="button" aria-label="Hapus pencarian"
            className="header-toko__hapus absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-kontrol text-brand-700 hover:bg-brand-50"
            onClick={() => { onCari(""); inputRef.current?.focus(); }}><X aria-hidden="true" className="size-4" /></button>}
        </form>
        <Link href="/keranjang" aria-current={halaman === "keranjang" ? "page" : undefined} className="header-toko__keranjang relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-kontrol border border-brand-400 bg-brand-800 px-1.5 py-1 text-sm font-semibold hover:bg-brand-700 lg:flex-row lg:gap-1.5 lg:px-3">
          <ShoppingCart aria-hidden="true" className="size-5 shrink-0" />
          <span className="sr-only md:hidden">Keranjang </span>
          <span className="header-toko__label-keranjang text-[0.6875rem] leading-tight lg:text-sm">Keranjang</span>
          <span className="header-toko__badge-keranjang absolute -top-2 -right-1 scale-75 lg:static lg:scale-100"><JumlahKeranjang jumlah={jumlah} /></span>
        </Link>
        <MenuAkun nama={akun === null ? null : akun?.nama} />
        <div className="header-toko__layanan flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-brand-700 text-xs">
          <span className="flex items-center gap-1 text-brand-100"><MapPin aria-hidden="true" className="hidden size-4 shrink-0 min-[400px]:block" />Area layanan{pengantaran && <span className="hidden lg:inline"> · {pengantaran.zona.filter((z) => z.wilayah.length > 0).length} zona</span>}</span>
          <div role="group" aria-label="Cara menerima pesanan" className="flex flex-wrap gap-1">
            {(["antar", "ambil"] as const).map((nilai) => (
              <button key={nilai} type="button" aria-pressed={cara === nilai} onClick={() => pilihCaraTerimaToko(nilai)}
                className="min-h-11 cursor-pointer rounded-kontrol border border-brand-400 px-2 font-semibold hover:bg-brand-800 aria-pressed:bg-brand-100 aria-pressed:text-brand-900">
                {nilai === "antar" ? "Antar" : "Ambil di toko"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

export function KonteksBelanjaPonsel() {
  const akun = useAkunPembeli();
  const cara = useCaraTerimaToko();

  return (
    <div className="mb-4 flex items-center justify-between gap-3 md:hidden">
      <div className="relative min-w-0">
        <label htmlFor="cara-terima-katalog" className="sr-only">Cara menerima pesanan</label>
        <select id="cara-terima-katalog" value={cara}
          onChange={(event) => pilihCaraTerimaToko(event.target.value === "ambil" ? "ambil" : "antar")}
          className="min-h-11 w-full cursor-pointer appearance-none rounded-kontrol border border-brand-700 bg-brand-50 py-2 pr-9 pl-3 text-sm font-semibold text-brand-900 hover:bg-brand-100">
          <option value="antar">Antar ke rumah</option>
          <option value="ambil">Ambil di toko</option>
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-brand-700" />
      </div>
      <div className="flex w-20 shrink-0 justify-end">
        {akun === undefined ? (
          <span aria-hidden="true" className="h-11 w-full rounded-kontrol bg-brand-100" />
        ) : (
          <Link href={akun ? "/akun" : "/masuk"}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-kontrol border border-brand-700 bg-permukaan px-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            {akun ? "Akun" : "Masuk"}
          </Link>
        )}
      </div>
    </div>
  );
}

function dengarkanHash(ubah: () => void) {
  window.addEventListener("hashchange", ubah);
  return () => window.removeEventListener("hashchange", ubah);
}

export function NavigasiPonsel({
  jumlah, halaman = "katalog", katalogDisaring = false, onBeranda,
}: { jumlah: number; halaman?: HalamanToko; katalogDisaring?: boolean; onBeranda?: () => void }) {
  const akun = useAkunPembeli();
  const diAkun = akun ? halaman === "akun" : halaman === "pesanan";
  const IkonAkun = akun ? UserRound : ReceiptText;
  const hash = useSyncExternalStore(dengarkanHash, () => window.location.hash, () => "");
  const dasar = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-sm text-xs leading-tight";
  const aktif = "font-bold text-brand-700";
  const ikon = "relative grid h-7 w-12 place-items-center rounded-full";
  const diKatalog = halaman === "katalog" && (katalogDisaring || hash === "#katalog" || hash === "#kategori-beranda");
  const diBeranda = halaman === "katalog" && !diKatalog;
  const diKeranjang = halaman === "keranjang" || halaman === "checkout";
  const labelBeranda = (
    <>
      <span className={`${ikon} ${diBeranda ? "bg-brand-100" : ""}`}><Store aria-hidden="true" className="size-5" /></span>
      Beranda
    </>
  );
  const labelKatalog = (
    <>
      <span className={`${ikon} ${diKatalog ? "bg-brand-100" : ""}`}><List aria-hidden="true" className="size-5" /></span>
      Katalog
    </>
  );

  return (
    <nav aria-label="Navigasi ponsel" className="navigasi-ponsel fixed inset-x-0 bottom-0 z-20 border-t border-garis bg-permukaan md:hidden">
      <ul className="mx-auto grid max-w-[36rem] grid-cols-4 px-1 text-sekunder">
        <li>
          {halaman === "katalog" ? (
            <a href="#awal" onClick={(event) => {
              if (katalogDisaring && onBeranda) { event.preventDefault(); onBeranda(); }
            }} aria-current={diBeranda ? "location" : undefined} className={`${dasar} ${diBeranda ? aktif : ""}`}>{labelBeranda}</a>
          ) : <Link href="/" className={dasar}>{labelBeranda}</Link>}
        </li>
        <li>
          {halaman === "katalog" ? (
            <a href={katalogDisaring ? "#katalog" : "#kategori-beranda"} aria-current={diKatalog ? "location" : undefined} className={`${dasar} ${diKatalog ? aktif : ""}`}>{labelKatalog}</a>
          ) : <Link href="/#kategori-beranda" className={dasar}>{labelKatalog}</Link>}
        </li>
        <li>
          <Link href={akun ? "/akun" : "/pesanan"} aria-current={diAkun ? "page" : undefined} className={`${dasar} ${diAkun ? aktif : ""}`}>
            <span className={`${ikon} ${diAkun ? "bg-brand-100" : ""}`}><IkonAkun aria-hidden="true" className="size-5" /></span>
            {akun ? "Akun" : "Pesanan"}
          </Link>
        </li>
        <li>
          <Link href="/keranjang" aria-current={halaman === "keranjang" ? "page" : undefined} className={`${dasar} ${diKeranjang ? aktif : ""}`}>
            <span className={`${ikon} ${diKeranjang ? "bg-brand-100" : ""}`}>
              <ShoppingCart aria-hidden="true" className="size-5" />
              <span className="absolute -top-1 right-0 scale-75 origin-top-right">
                <JumlahKeranjang jumlah={jumlah} />
              </span>
            </span>
            Keranjang
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export function FooterToko({ pengaturanCheckout }: { pengaturanCheckout?: KonfigurasiCheckout } = {}) {
  const pengantaranPublik = usePengantaran();
  const pengantaran = pengaturanCheckout ?? pengantaranPublik;
  return (
    <footer className="bg-brand-900 text-white">
      <div className="bingkai-toko flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-0 py-2 text-sm">
        <div className="min-w-0">
          <span className="font-bold break-words">{pengantaran?.namaToko ?? "Kelontong Online"}</span>
          {pengantaran?.alamatToko && <p className="text-xs break-words text-brand-100 sm:text-sm">{pengantaran.alamatToko}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          {pengantaran?.whatsappToko && (
            <a href={`https://wa.me/${pengantaran.whatsappToko.slice(1)}`} className="inline-flex min-h-9 items-center rounded-sm px-1 font-semibold underline underline-offset-4 focus-visible:outline-madu">
              WhatsApp toko
            </a>
          )}
          {pengantaran && <span className="text-xs text-brand-100 sm:text-sm">Buka {pengantaran.jamBuka.replace(":", ".")}-{pengantaran.jamTutup.replace(":", ".")} WIB</span>}
          <Link href="/faq" className="inline-flex min-h-9 items-center rounded-sm px-1 font-semibold underline underline-offset-4 focus-visible:outline-madu">FAQ</Link>
        </div>
      </div>
    </footer>
  );
}
