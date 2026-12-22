"use client";

import { ArrowLeft, CircleAlert, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IlustrasiProduk } from "@/components/katalog/kartu-produk";
import { LangkahBelanja } from "@/components/toko/langkah-belanja";
import { FooterToko, HeaderToko, NavigasiPonsel } from "@/components/toko/navigasi";
import { Kartu, Tombol } from "@/components/ui/dasar";
import { StepperJumlah } from "@/components/ui/stepper-jumlah";
import { ambilCatatanKeranjang, hapusProduk, mintaRingkasanKeranjang, ubahJumlahProduk, useKeranjang } from "@/lib/keranjang";
import { formatJumlah, keRibuan, rupiah, type Produk } from "@/lib/produk";
import { pilihCaraTerimaToko, useCaraTerimaToko } from "@/lib/cara-terima-toko";
import { usePengantaran } from "@/lib/use-pengantaran";
import { bacaJumlahMasukan, type JumlahBarangKeranjang, type RingkasanKeranjang } from "@/lib/ringkasan-keranjang";

type Hasil = { kunci: string } & ({ ringkasan: RingkasanKeranjang } | { galat: true });

const tautanUtama = "inline-flex min-h-11 items-center justify-center rounded-kontrol bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700 active:bg-brand-800";

export function Keranjang() {
  const { items, jumlah, siap } = useKeranjang();
  const caraTerima = useCaraTerimaToko();
  const pengantaran = usePengantaran();
  const [kataKunci, setKataKunci] = useState("");
  const [waktu, setWaktu] = useState<number | null>(null);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [catatan, setCatatan] = useState<string[]>([]);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [menunggu, setMenunggu] = useState<string[]>([]);
  const [ulangan, setUlangan] = useState(0);
  const kunciIsi = JSON.stringify(items.map(({ productId, qty }) => ({ productId, qty: String(keRibuan(qty) / 1000) })));
  const cariRef = useRef<HTMLInputElement>(null);
  const judulRef = useRef<HTMLHeadingElement>(null);
  const caraTerimaRef = useRef<HTMLParagraphElement>(null);
  const router = useRouter();

  useEffect(() => {
    const perbarui = () => setWaktu(Date.now());
    const mulai = window.setTimeout(() => {
      perbarui();
      setCatatan(ambilCatatanKeranjang());
    }, 0);
    const timer = window.setInterval(perbarui, 30_000);
    return () => {
      window.clearTimeout(mulai);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!siap || kunciIsi === "[]") return;
    const daftar = JSON.parse(kunciIsi) as JumlahBarangKeranjang[];
    let timer: number;
    let pengendali: AbortController | undefined;

    async function muat() {
      window.clearTimeout(timer);
      pengendali?.abort();
      const aktif = new AbortController();
      pengendali = aktif;
      try {
        const ringkasan = await mintaRingkasanKeranjang(daftar, undefined, aktif.signal);
        if (aktif.signal.aborted) return;
        setHasil({ kunci: kunciIsi, ringkasan });
        timer = window.setTimeout(muat, Math.max(250, ringkasan.perbaruiDalam));
      } catch {
        if (aktif.signal.aborted) return;
        setHasil({ kunci: kunciIsi, galat: true });
        timer = window.setTimeout(muat, 30_000);
      }
    }

    const saatTerlihat = () => {
      if (document.visibilityState === "visible") void muat();
    };
    void muat();
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => {
      pengendali?.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", saatTerlihat);
    };
  }, [kunciIsi, siap, ulangan]);

  const hasilSaatIni = hasil?.kunci === kunciIsi ? hasil : null;
  const ringkasan = hasilSaatIni && "ringkasan" in hasilSaatIni ? hasilSaatIni.ringkasan : null;
  const baris = ringkasan?.baris ?? [];
  const barangValid = baris.length > 0 && !menunggu.length && baris.every((item) => !item.galat);
  const kurangMinimum = caraTerima === "antar" && barangValid && ringkasan && pengantaran
    ? Math.max(0, pengantaran.minimumAntar - ringkasan.subtotal) : 0;
  const bolehCheckout = barangValid && kurangMinimum === 0;

  function keKategori(pilihan: string) {
    const query = new URLSearchParams();
    if (pilihan) query.set("kategori", pilihan);
    if (kataKunci.trim()) query.set("q", kataKunci.trim());
    router.push(query.size ? `/?${query}` : "/");
  }

  async function ubahBaris(id: string, produk: Produk | undefined, nilai: number) {
    const nama = produk?.name ?? "Barang tidak tersedia";
    setGalat((lama) => ({ ...lama, [id]: "" }));
    setMenunggu((lama) => [...lama, id]);
    const hasil = nilai === 0 ? await hapusProduk(id) : produk ? await ubahJumlahProduk(produk, nilai) : null;
    setMenunggu((lama) => lama.filter((aktif) => aktif !== id));
    if (!hasil) return;
    if ("galat" in hasil) {
      setGalat((lama) => ({ ...lama, [id]: hasil.galat }));
      return;
    }

    const daftar = hasil.ringkasan.baris.map(({ productId, qty }) => ({ productId, qty: String(qty / 1000) }));
    setHasil({ kunci: JSON.stringify(daftar), ringkasan: hasil.ringkasan });
    if (hasil.qty === 0) {
      judulRef.current?.focus();
      setPesan(`${nama} dihapus dari keranjang.`);
    } else {
      setPesan(`${nama} sekarang ${formatJumlah(hasil.qty)} ${produk?.unit ?? ""} di keranjang.`);
    }
  }

  function ubahTeks(produk: Produk, teks: string) {
    const nilai = bacaJumlahMasukan(teks);
    if (nilai === null) {
      setGalat((lama) => ({
        ...lama, [produk.id]: "Masukkan angka dengan paling banyak tiga angka desimal, misalnya 0,5.",
      }));
      return;
    }
    void ubahBaris(produk.id, produk, nilai);
  }

  return (
    <div id="awal" className="etalase">
      <HeaderToko
        halaman="keranjang"
        jumlah={jumlah}
        waktu={waktu}
        kataKunci={kataKunci}
        kategori=""
        onCari={setKataKunci}
        onKategori={keKategori}
        inputRef={cariRef}
      />
      <main id="keranjang" tabIndex={-1} className="bingkai-toko halaman-keranjang">
        <LangkahBelanja aktif="Keranjang" />
        <Link href="/" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />Kembali ke katalog
        </Link>
        <h1 ref={judulRef} tabIndex={-1} className="mt-3 mb-2 font-bold text-brand-900 md:mt-4 md:mb-3">Keranjang</h1>
        {catatan.length > 0 && (
          <div role="status" className="mb-4 rounded-kartu border border-garis bg-latar-peringatan p-3 text-sm text-peringatan">
            <p className="mb-1 font-bold">Penyesuaian Beli Lagi</p>
            <ul className="list-disc pl-4">{catatan.map((teks) => <li key={teks}>{teks}</li>)}</ul>
          </div>
        )}
        {siap && jumlah > 0 && <p className="mb-5 text-sekunder">{jumlah} barang</p>}
        {!siap ? (
          <p role="status" className="text-sekunder">Memuat keranjang…</p>
        ) : items.length === 0 ? (
          <Kartu className="pesan-belanja mt-5">
            <ShoppingBag aria-hidden="true" className="mb-3 size-10 rounded-kontrol bg-brand-100 p-2 text-brand-700" />
            <h2 className="font-bold text-brand-900">Keranjang masih kosong</h2>
            <p className="mt-2 text-sekunder">Pilih barang dari katalog untuk mulai belanja.</p>
            <Link href="/" className={`${tautanUtama} mt-5`}>Lihat katalog</Link>
          </Kartu>
        ) : hasilSaatIni && "galat" in hasilSaatIni ? (
          <Kartu className="pesan-belanja">
            <p role="alert" className="text-galat">Harga dan stok keranjang belum bisa diperiksa.</p>
            <Tombol className="mt-3" onClick={() => setUlangan((nilai) => nilai + 1)}>Coba lagi</Tombol>
          </Kartu>
        ) : !ringkasan ? (
          <p role="status" className="text-sekunder">Memeriksa harga dan stok keranjang…</p>
        ) : (
            <div className="susunan-belanja">
              <ul aria-label="Barang di keranjang" className="grid min-w-0 gap-2">
                {baris.map(({ produk, qty, stok, harga, hargaItem, productId: id, galat: dariServer }) => {
                  const nama = produk?.name ?? "Barang tidak tersedia";
                  const kelipatan = produk ? keRibuan(produk.qtyStep) : 0;
                  const sedangDiperiksa = menunggu.includes(id);
                  const pesanItem = galat[id] || dariServer;
                  const galatId = pesanItem ? `galat-jumlah-${id}` : undefined;
                  return (
                    <li key={id}>
                      <Kartu className="baris-keranjang" aria-busy={sedangDiperiksa}>
                        <div className="baris-keranjang__produk">
                          {produk ? (
                            <IlustrasiProduk produk={produk} />
                          ) : (
                            <ShoppingBag aria-hidden="true" className="size-11 rounded-kontrol bg-brand-100 p-2.5 text-brand-700" />
                          )}
                          <div className="min-w-0">
                            <h2 className="text-base leading-tight font-bold">{nama}</h2>
                            <p className="mt-1 text-sm text-sekunder">
                              {produk ? (
                                <>
                                  {rupiah(harga)} / {produk.unit}
                                  {harga < produk.price && <del className="ml-2"><span className="sr-only">Harga normal </span>{rupiah(produk.price)}</del>}
                                </>
                              ) : "Hapus barang ini untuk melanjutkan belanja."}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus ${nama}`}
                          className="baris-keranjang__hapus grid size-11 cursor-pointer place-items-center rounded-kontrol text-sekunder hover:bg-latar-galat hover:text-galat"
                          disabled={sedangDiperiksa}
                          onClick={() => { void ubahBaris(id, produk, 0); }}
                        >
                          <Trash2 aria-hidden="true" className="size-5" />
                        </button>
                        {produk && (
                          <>
                            <div className="baris-keranjang__jumlah">
                              <StepperJumlah
                                label={`jumlah ${nama}`}
                                satuan={produk.unit}
                                jumlah={qty}
                                minimum={0}
                                maksimum={stok}
                                kelipatan={kelipatan}
                                disabled={sedangDiperiksa}
                                onChange={(nilai) => { void ubahBaris(id, produk, nilai); }}
                                onBatasAtas={() => { void ubahBaris(id, produk, qty + kelipatan); }}
                                edit={{
                                  onCommit: (teks) => ubahTeks(produk, teks),
                                  onDraft: (teks) => {
                                    const nilai = bacaJumlahMasukan(teks);
                                    if (galat[id] && nilai !== null && nilai <= stok && kelipatan > 0 && nilai % kelipatan === 0) {
                                      setGalat((lama) => ({ ...lama, [id]: "" }));
                                    }
                                  },
                                  galatId,
                                }}
                              />
                            </div>
                            <p className="baris-keranjang__harga text-harga text-brand-900">
                              <span className="sr-only">Harga item </span>{rupiah(hargaItem)}
                            </p>
                          </>
                        )}
                        {pesanItem && (
                          <p id={galatId} role="alert" className="baris-keranjang__galat flex gap-2 text-sm text-galat">
                            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{pesanItem}
                          </p>
                        )}
                      </Kartu>
                    </li>
                  );
                })}
              </ul>
              <aside aria-labelledby="ringkasan-pesanan" className="ringkasan-keranjang rounded-kartu border border-brand-200 bg-brand-50 p-4">
                <h2 id="ringkasan-pesanan" className="mb-3 font-bold text-brand-900">Ringkasan pesanan</h2>
                <dl>
                  <div className="flex flex-wrap justify-between gap-x-2 border-b border-garis pb-3">
                    <dt className="text-sekunder">Subtotal</dt>
                    <dd className="font-semibold">{rupiah(ringkasan.subtotal)}</dd>
                  </div>
                  <div className="mt-2 flex flex-wrap justify-between gap-x-2 font-bold">
                    <dt>Total sementara</dt>
                    <dd className="text-harga text-brand-900">{rupiah(ringkasan.subtotal)}</dd>
                  </div>
                </dl>
                <p className="mt-1 text-sm text-sekunder">{caraTerima === "antar" ? "Ongkir dihitung saat checkout." : "Ambil di toko tanpa ongkir."}</p>
                <p ref={caraTerimaRef} tabIndex={-1} role="status" className="mt-3 text-sm text-brand-900">
                  Cara menerima <strong>{caraTerima === "antar" ? "Antar ke rumah" : "Ambil di toko"}</strong>
                </p>
                {kurangMinimum > 0 && (
                  <div className="mt-3 grid gap-2 rounded-kontrol bg-latar-peringatan p-3 text-sm text-peringatan">
                    <p role="status" className="font-semibold">
                      Tambah {rupiah(kurangMinimum)} untuk memenuhi minimum belanja antar.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link href="/#katalog" className="inline-flex min-h-11 items-center rounded-kontrol px-2 font-semibold text-brand-700 underline underline-offset-4">
                        Tambah barang
                      </Link>
                      <Tombol varian="sekunder" className="px-3 text-sm" onClick={() => {
                        pilihCaraTerimaToko("ambil");
                        caraTerimaRef.current?.focus();
                      }}>Beralih ke ambil di toko</Tombol>
                    </div>
                  </div>
                )}
                {bolehCheckout ? (
                  <Link href="/checkout" prefetch={false} className={`${tautanUtama} mt-4 w-full`}>Lanjut ke Checkout</Link>
                ) : (
                  <>
                    {menunggu.length ? (
                      <p role="status" className="mt-3 text-sm text-sekunder">Memeriksa jumlah barang…</p>
                    ) : !barangValid && (
                      <p className="mt-3 text-sm text-galat">Sesuaikan jumlah atau hapus barang yang tidak tersedia untuk lanjut.</p>
                    )}
                    <Tombol disabled className="mt-4 w-full">Lanjut ke Checkout</Tombol>
                  </>
                )}
              </aside>
            </div>
        )}
        <p role="status" className="sr-only">{pesan}</p>
      </main>
      <FooterToko />
      <NavigasiPonsel halaman="keranjang" jumlah={jumlah} />
    </div>
  );
}
