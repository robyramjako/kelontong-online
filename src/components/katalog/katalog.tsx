"use client";

import { ArrowDown, CircleAlert, SearchX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FooterToko, HeaderToko, KonteksBelanjaPonsel, NavigasiPonsel } from "@/components/toko/navigasi";
import { Tombol } from "@/components/ui/dasar";
import { kanalEtalase } from "@/lib/etalase";
import { useKeranjang } from "@/lib/keranjang";
import { hargaPromo, kategoriProduk, type Produk } from "@/lib/produk";
import { KartuProduk } from "./kartu-produk";

type Hasil =
  | { kunci: string; status: "berhasil"; daftar: Produk[] }
  | { kunci: string; status: "galat" };

function pasangGeserKategori(rel: HTMLDivElement | null) {
  if (!rel) return;

  const mobile = window.matchMedia("(width < 48rem)");
  function geserDenganRoda(event: WheelEvent) {
    if (!rel || !mobile.matches || !event.cancelable || event.deltaX || !event.deltaY
      || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;

    const pengali = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rel.clientWidth : 1;
    const batas = rel.scrollWidth - rel.clientWidth;
    const tujuan = Math.max(0, Math.min(batas, rel.scrollLeft + event.deltaY * pengali));
    if (tujuan === rel.scrollLeft) return;

    event.preventDefault();
    rel.scrollLeft = tujuan;
  }

  rel.addEventListener("wheel", geserDenganRoda, { passive: false });
  return () => rel.removeEventListener("wheel", geserDenganRoda);
}

function SkeletonKatalog() {
  return (
    <ul aria-hidden="true" className="grid-katalog" data-skeleton>
      {Array.from({ length: 8 }, (_, indeks) => (
        <li key={indeks} className="kartu-katalog">
          <div className="ilustrasi-produk skeleton-katalog" />
          <div className="skeleton-katalog mt-3 h-4 w-4/5" />
          <div className="skeleton-katalog mt-5 h-5 w-1/2" />
          <div className="skeleton-katalog mt-3 h-3 w-2/3" />
          <div className="skeleton-katalog mt-3 h-11" />
        </li>
      ))}
    </ul>
  );
}

function KeadaanKatalog({ galat, onTindakan }: { galat: boolean; onTindakan: () => void }) {
  const Ikon = galat ? CircleAlert : SearchX;

  return (
    <section className="katalog__keadaan" aria-labelledby="keadaan-katalog">
      <span className={`mb-4 grid size-12 place-items-center rounded-full ${galat ? "bg-latar-galat text-galat" : "bg-krem text-teks-madu"}`}>
        <Ikon aria-hidden="true" className="size-6" />
      </span>
      <div role={galat ? "alert" : undefined}>
        <h2 id="keadaan-katalog" className={`mb-4 text-lg font-bold ${galat ? "text-galat" : "text-brand-900"}`}>
          {galat ? "Daftar barang belum bisa dimuat" : "Barang tidak ditemukan"}
        </h2>
        <p className="text-sm text-sekunder md:text-base">
          {galat ? "Coba lagi untuk memuat daftar barang." : "Coba kata lain atau reset filter."}
        </p>
      </div>
      <Tombol varian={galat ? "utama" : "sekunder"} onClick={onTindakan} className="mt-8 min-w-39">
        {galat ? "Coba lagi" : "Reset filter"}
      </Tombol>
    </section>
  );
}

export function Katalog({
  qAwal, kategoriAwal, demoGalat,
}: {
  qAwal: string;
  kategoriAwal: string;
  demoGalat: boolean;
}) {
  const [kataKunci, setKataKunci] = useState(qAwal);
  const [kategori, setKategori] = useState(kategoriAwal);
  const [ulangan, setUlangan] = useState(0);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [waktu, setWaktu] = useState<number | null>(null);
  const { items, jumlah } = useKeranjang();
  const cariRef = useRef<HTMLInputElement>(null);
  const hasilRef = useRef<HTMLDivElement>(null);
  const q = kataKunci.trim();
  const kunci = JSON.stringify([q, kategori, demoGalat, ulangan]);
  const saatIni = hasil?.kunci === kunci ? hasil : null;
  const tersedia = saatIni?.status === "berhasil" ? saatIni.daftar : null;
  const daftar = tersedia?.filter((p) => !p.isBundle);
  const paket = tersedia?.filter((p) => p.isBundle);
  const beranda = !q && !kategori && !demoGalat;
  const JudulKatalog = beranda ? "h2" : "h1";
  const JudulPaket = beranda ? "h3" : "h2";
  const promo = beranda ? daftar?.filter((p) => hargaPromo(p, waktu ?? 0)).slice(0, 4) : undefined;
  const qtyPerProduk = new Map(items.map(({ productId, qty }) => [productId, qty]));

  useEffect(() => {
    const perbaruiWaktu = () => setWaktu(Date.now());
    const mulai = window.setTimeout(perbaruiWaktu, 0);
    const timer = window.setInterval(perbaruiWaktu, 30_000);
    return () => {
      window.clearTimeout(mulai);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const pengendali = new AbortController();
    const parameter = new URLSearchParams({ sertakanPaket: "1" });
    if (q) parameter.set("q", q);
    if (kategori) parameter.set("kategori", kategori);
    if (demoGalat) parameter.set("demo", "galat");
    const query = parameter.toString();
    const endpoint = query ? `/api/produk?${query}` : "/api/produk";

    let permintaan = 0;
    async function muatProduk() {
      const nomor = ++permintaan;
      try {
        const respons = await fetch(endpoint, { signal: pengendali.signal, cache: "no-store" });
        if (!respons.ok) throw new Error("Daftar produk gagal dimuat");
        const data: unknown = await respons.json();
        if (!Array.isArray(data)) throw new Error("Daftar produk tidak valid");
        if (!pengendali.signal.aborted && nomor === permintaan) {
          setWaktu(Date.now());
          setHasil({ status: "berhasil", kunci, daftar: data as Produk[] });
        }
      } catch {
        if (!pengendali.signal.aborted && nomor === permintaan) setHasil({ status: "galat", kunci });
      }
    }

    const timer = window.setTimeout(muatProduk, 180);
    const kanal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(kanalEtalase);
    const saatTerlihat = () => { if (document.visibilityState === "visible") void muatProduk(); };
    kanal?.addEventListener("message", muatProduk);
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => {
      kanal?.close();
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.clearTimeout(timer);
      pengendali.abort();
    };
  }, [demoGalat, kategori, kunci, q]);

  function ubahFilter(pencarian: string, pilihan: string, kembaliBeranda = false) {
    setKataKunci(pencarian);
    setKategori(pilihan);
    const url = new URL(window.location.href);
    if (pencarian.trim()) url.searchParams.set("q", pencarian.trim());
    else url.searchParams.delete("q");
    if (pilihan) url.searchParams.set("kategori", pilihan);
    else url.searchParams.delete("kategori");
    if (kembaliBeranda) url.hash = "awal";
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
    if (kembaliBeranda) {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      window.scrollTo(0, 0);
    }
  }

  function resetFilter() {
    ubahFilter("", "");
    cariRef.current?.focus();
  }

  function cobaLagi() {
    hasilRef.current?.focus();
    setUlangan((sebelumnya) => sebelumnya + 1);
  }

  const filterKategori = (
    <div ref={pasangGeserKategori} role="group" aria-label="Filter kategori" className="filter-katalog">
      {kategoriProduk.map(({ id, nama }) => (
        <button
          type="button"
          key={id}
          aria-label={nama}
          aria-pressed={kategori === id}
          onClick={() => ubahFilter(kataKunci, id)}
          className="filter-katalog__tombol"
        >
          {nama}
        </button>
      ))}
    </div>
  );

  return (
    <div id="awal" className="etalase">
      <HeaderToko
        jumlah={jumlah}
        waktu={waktu}
        kataKunci={kataKunci}
        kategori={kategori}
        onCari={(nilai) => ubahFilter(nilai, kategori)}
        onKategori={(nilai) => ubahFilter(kataKunci, nilai)}
        inputRef={cariRef}
      />
      <main id="konten-toko" tabIndex={-1} className="bingkai-toko katalog">
        <KonteksBelanjaPonsel />
        {beranda && (
          <section aria-labelledby="judul-beranda" className="mb-(--jarak-bagian) grid gap-(--jarak-bagian) max-md:grid-cols-1">
            <div className="flex flex-wrap items-center justify-between gap-(--gutter) rounded-kartu bg-brand-100 p-(--jarak-bagian)">
              <div className="min-w-0 flex-[1_1_min(100%,20rem)]">
                <h1 id="judul-beranda" className="font-bold text-brand-900">Belanja kebutuhan harian</h1>
                <p className="mt-2 text-sekunder">Diantar kurir toko atau ambil sendiri.</p>
              </div>
              <a href="#kategori-beranda" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-kontrol bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 md:hidden">
                Lihat katalog <ArrowDown aria-hidden="true" className="size-4 shrink-0" />
              </a>
              <a href="#katalog" className="hidden min-h-11 w-fit items-center gap-2 rounded-kontrol bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 md:inline-flex">
                Lihat katalog <ArrowDown aria-hidden="true" className="size-4 shrink-0" />
              </a>
            </div>
            <div id="kategori-beranda" tabIndex={-1} className="md:hidden">{filterKategori}</div>
            {(promo?.length || tersedia) ? (
              <section id="promo" aria-labelledby="judul-promo">
                <h2 id="judul-promo" className="mb-3 font-bold text-brand-900">Promo hari ini</h2>
                {promo?.length ? <ul className="grid-katalog" aria-label="Produk promo">
                  {promo.map((produk) => (
                    <KartuProduk key={produk.id} produk={produk} sekarang={waktu ?? 0}
                      qtyDalamKeranjang={qtyPerProduk.get(produk.id) ?? "0"} heading="h3" />
                  ))}
                </ul> : <p className="text-sekunder">Belum ada promo aktif.</p>}
              </section>
            ) : null}
          </section>
        )}
        <section id="katalog" tabIndex={-1} aria-labelledby="judul-katalog">
          <JudulKatalog id="judul-katalog" className="mb-4 font-bold text-brand-900">Katalog produk</JudulKatalog>
          <div className={beranda ? "hidden md:block" : undefined}>{filterKategori}</div>
          <div role="status" className="katalog__ringkasan">
            {!saatIni && <span>Memuat barang…</span>}
            {daftar && daftar.length > 0 && (
              <>
                <span>{daftar.length} produk{paket?.length ? ` dan ${paket.length} paket` : ""}</span>
                <span className="text-brand-700">Nama A–Z</span>
              </>
            )}
            {tersedia?.length === 0 && <span className="sr-only">Barang tidak ditemukan.</span>}
          </div>
          <div ref={hasilRef} tabIndex={-1} aria-busy={!saatIni}>
            {!saatIni && <SkeletonKatalog />}
            {saatIni?.status === "galat" && <KeadaanKatalog galat onTindakan={cobaLagi} />}
            {tersedia?.length === 0 && <KeadaanKatalog galat={false} onTindakan={resetFilter} />}
            {(paket?.length || (beranda && tersedia)) ? (
              <section id="paket-sembako" className="mb-6" aria-labelledby="bagian-paket-sembako">
                <JudulPaket id="bagian-paket-sembako" className="mb-3 text-xl font-bold text-brand-900">Paket sembako</JudulPaket>
                {paket?.length ? <ul className="grid-katalog daftar-paket" aria-label="Daftar paket sembako">
                  {paket.map((produk) => (
                    <KartuProduk key={produk.id} produk={produk} sekarang={waktu ?? 0}
                      qtyDalamKeranjang={qtyPerProduk.get(produk.id) ?? "0"} heading={beranda ? "h4" : "h3"} />
                  ))}
                </ul> : <p className="text-sekunder">Belum ada paket sembako aktif.</p>}
              </section>
            ) : null}

            {daftar && daftar.length > 0 && (
              <ul className="grid-katalog" aria-label="Daftar produk">
                {daftar.map((produk) => (
                  <KartuProduk
                    key={produk.id}
                    produk={produk}
                    sekarang={waktu ?? 0}
                    qtyDalamKeranjang={qtyPerProduk.get(produk.id) ?? "0"}
                   
                    heading={beranda ? "h3" : "h2"}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
      <FooterToko />
      <NavigasiPonsel jumlah={jumlah} katalogDisaring={!beranda} onBeranda={() => ubahFilter("", "", true)} />

    </div>
  );
}
