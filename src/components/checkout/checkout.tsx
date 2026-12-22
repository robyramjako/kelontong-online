"use client";

import { ArrowLeft, CircleAlert, CircleCheck, Clock3, ShoppingBag, Store, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LangkahBelanja } from "@/components/toko/langkah-belanja";
import { FooterToko, HeaderToko, NavigasiPonsel } from "@/components/toko/navigasi";
import { Input, Kartu, LencanaStatus, Tombol } from "@/components/ui/dasar";
import { jadwalToko, type BalasanCheckout, type FieldCheckout, type GalatCheckout, type KonfigurasiCheckout, type MetodePembayaran } from "@/lib/checkout";
import { pilihCaraTerimaToko, useCaraTerimaToko } from "@/lib/cara-terima-toko";
import type { DataPembeli } from "@/lib/akun-pembeli";
import { usePengantaran } from "@/lib/use-pengantaran";
import { selesaikanKeranjang, useKeranjang } from "@/lib/keranjang";
import { rupiah } from "@/lib/produk";
import { ingatPesanan } from "@/lib/riwayat-pesanan";

const lokus: Partial<Record<FieldCheckout, string>> = {
  cara: "cara-antar", minimum: "cara-antar", wilayah: "checkout-wilayah",
  nama: "checkout-nama", telepon: "checkout-telepon", alamat: "checkout-alamat",
  pembayaran: "checkout-pembayaran", voucher: "checkout-voucher", barang: "kembali-keranjang",
};
const gayaInput = "min-h-11 w-full rounded-kontrol border border-sekunder bg-permukaan px-3 py-2 aria-invalid:border-galat";
const pilihanTerima = [
  { id: "antar", label: "Antar ke rumah", Ikon: Truck },
  { id: "ambil", label: "Ambil di toko", Ikon: Store },
] as const;

async function kirim(path: string, body: string, signal?: AbortSignal): Promise<BalasanCheckout> {
  const respons = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body, signal,
  });
  return respons.json();
}

function GalatKolom({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1 flex items-start gap-1.5 text-sm text-galat">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{children}
    </p>
  );
}

function BarisRingkasan({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-sm text-sekunder">{label}</dt>
      <dd className="shrink-0 text-right font-semibold">{children}</dd>
    </div>
  );
}

export function Checkout({ awal, profil }: { awal: KonfigurasiCheckout; profil?: Omit<DataPembeli, "email"> }) {
  const router = useRouter();
  const { items, jumlah, siap } = useKeranjang();
  const cara = useCaraTerimaToko();
  const publik = usePengantaran();
  const pengaturanTerkini = publik && publik.versi > awal.versi ? publik : awal;
  const [nama, setNama] = useState(profil?.nama ?? "");
  const [telepon, setTelepon] = useState(profil?.telepon ?? "");
  const [wilayah, setWilayah] = useState(() => {
    const tersimpan = profil?.alamatTersimpan?.wilayah ?? "";
    return awal.zona.some((z) => z.wilayah.includes(tersimpan)) ? tersimpan : "";
  });
  const [alamat, setAlamat] = useState(profil?.alamatTersimpan?.alamat ?? "");
  const [pembayaran, setPembayaran] = useState<MetodePembayaran>("cod");
  const [drafVoucher, setDrafVoucher] = useState("");
  const [voucher, setVoucher] = useState("");
  const [kataKunci, setKataKunci] = useState("");
  const [waktu, setWaktu] = useState<number | null>(null);
  const [ulangan, setUlangan] = useState(0);
  const [kutipan, setKutipan] = useState<{ kunci: string; data: BalasanCheckout } | null>(null);
  const [galatKirim, setGalatKirim] = useState<GalatCheckout>({});
  const [proses, setProses] = useState(false);
  const [tautanStatus, setTautanStatus] = useState("");
  const cariRef = useRef<HTMLInputElement>(null);
  const galatRef = useRef<HTMLDivElement>(null);
  const permintaan = useRef<{ data: string; id: string } | null>(null);

  const barang = items.map(({ productId, qty }) => ({ productId, qty }));
  const isi = JSON.stringify({ barang, cara, wilayah: cara === "antar" ? wilayah : "", voucher });
  const kunci = `${pengaturanTerkini.versi}:${ulangan}:${isi}`;
  const kosong = siap && barang.length === 0;
  const aktif = kutipan?.kunci === kunci ? kutipan.data : null;
  const ringkasan = aktif?.ringkasan;
  const pengantaran = aktif?.pengantaran ?? pengaturanTerkini;
  const bisaKirim = Boolean(ringkasan && !Object.keys(aktif?.galat ?? {}).length);
  const galat = { ...aktif?.galat, ...galatKirim };
  const jadwal = waktu === null ? null : jadwalToko(waktu, pengantaran);
  const jamBuka = pengantaran.jamBuka.replace(":", ".");
  const jamTutup = pengantaran.jamTutup.replace(":", ".");
  const galatWilayah = wilayah || galatKirim.wilayah ? galat.wilayah : undefined;
  const adaGalatKirim = Object.keys(galatKirim).length > 0;

  useEffect(() => {
    const perbarui = () => setWaktu(Date.now());
    const awal = window.setTimeout(perbarui, 0);
    const timer = window.setInterval(perbarui, 30_000);
    return () => {
      window.clearTimeout(awal);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!siap || kosong || tautanStatus) return;
    let timer: number;
    let kontrol: AbortController | undefined;

    async function muat() {
      window.clearTimeout(timer);
      kontrol?.abort();
      const aktif = new AbortController();
      kontrol = aktif;
      let data: BalasanCheckout;
      try {
        data = await kirim("/api/pesanan/ringkasan", isi, aktif.signal);
      } catch {
        data = { galat: { umum: "Ringkasan belum bisa dimuat. Coba lagi." } };
      }
      if (aktif.signal.aborted) return;
      setKutipan({ kunci, data });
      timer = window.setTimeout(muat, Math.max(250, data.perbaruiDalam ?? 30_000));
    }

    const saatTerlihat = () => {
      if (document.visibilityState === "visible") void muat();
    };
    void muat();
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => {
      kontrol?.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", saatTerlihat);
    };
  }, [isi, kunci, kosong, siap, tautanStatus]);

  useEffect(() => {
    if (adaGalatKirim) galatRef.current?.focus();
  }, [adaGalatKirim]);

  function ubah<T,>(setter: (nilai: T) => void, nilai: T) {
    setter(nilai);
    if (adaGalatKirim) setGalatKirim({});
  }

  function pakaiVoucher() {
    const kode = drafVoucher.trim().toUpperCase();
    if (!kode) {
      setGalatKirim({ voucher: "Isi kode voucher sebelum menekan Pakai." });
      return;
    }
    ubah(setVoucher, kode);
  }

  function keKategori(pilihan: string) {
    const query = new URLSearchParams();
    if (pilihan) query.set("kategori", pilihan);
    if (kataKunci.trim()) query.set("q", kataKunci.trim());
    router.push(query.size ? `/?${query}` : "/");
  }

  async function kirimPesanan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (proses || kosong || !bisaKirim || tautanStatus) return;
    setGalatKirim({});
    setProses(true);
    const payload = { barang, cara, wilayah, voucher, nama, telepon, alamat, pembayaran, akunDiperlukan: !!profil };
    const data = JSON.stringify(payload);
    try {
      if (permintaan.current?.data !== data) permintaan.current = { data, id: crypto.randomUUID() };
      const hasil = await kirim("/api/pesanan", JSON.stringify({ ...payload, idPermintaan: permintaan.current.id }));
      if (hasil.pesanan) {
        if (!hasil.pesanan.milikAkun) ingatPesanan(hasil.pesanan.token);
        const tujuan = `/pesanan/${encodeURIComponent(hasil.pesanan.token)}`;
        setTautanStatus(tujuan);
        if (selesaikanKeranjang(barang)) router.push(tujuan);
        return;
      }
      if (hasil.ringkasan) setKutipan({ kunci, data: hasil });
      setGalatKirim(hasil.galat ?? { umum: "Pesanan belum bisa dibuat. Coba lagi." });
    } catch {
      setGalatKirim({ umum: "Pesanan belum bisa dikirim. Periksa koneksi lalu coba lagi." });
    } finally {
      setProses(false);
    }
  }

  return (
    <div id="awal" className="etalase">
      <HeaderToko
        halaman="checkout" pengaturanCheckout={pengantaran} jumlah={jumlah} waktu={waktu} kataKunci={kataKunci} kategori=""
        onCari={setKataKunci} onKategori={keKategori} inputRef={cariRef}
      />
      <main id="checkout" tabIndex={-1} className="bingkai-toko flex-1 pt-3.5 pb-10 md:pt-[1.125rem]">
        <LangkahBelanja aktif="Checkout" />
        <Link id="kembali-keranjang" href="/keranjang" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />Kembali ke keranjang
        </Link>
        <h1 className="mt-3 mb-4 font-bold text-brand-900">Checkout</h1>
        {tautanStatus ? (
          <Kartu className="pesan-belanja">
            <h2 className="mb-2">Pesanan tersimpan</h2>
            <p>Jika keranjang masih berisi barang, muat ulang sebelum belanja lagi.</p>
            <Link href={tautanStatus} prefetch={false} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-700 underline">Lihat status pesanan</Link>
          </Kartu>
        ) : !siap ? (
          <p role="status">Memuat keranjang…</p>
        ) : kosong ? (
          <Kartu className="pesan-belanja">
            <ShoppingBag aria-hidden="true" className="mb-3 size-9 text-brand-700" />
            <h2 className="font-bold text-brand-900">Keranjang masih kosong</h2>
            <p className="mt-2 text-sekunder">Pilih barang dari katalog sebelum membuat pesanan.</p>
            <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-kontrol bg-brand-600 px-4 font-semibold text-white hover:bg-brand-700">Lihat katalog</Link>
          </Kartu>
        ) : (
          <form noValidate onSubmit={kirimPesanan}>
            {adaGalatKirim && (
              <div ref={galatRef} tabIndex={-1} role="alert" className="mb-4 rounded-kartu border border-galat bg-latar-galat p-4 text-galat">
                <h2 className="text-base font-bold">Periksa pesanan Anda</h2>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {(Object.keys(galatKirim) as FieldCheckout[]).map((kolom) => (
                    <li key={kolom}>{lokus[kolom] ? <a className="underline" href={`#${lokus[kolom]}`}>{galatKirim[kolom]}</a> : galatKirim[kolom]}</li>
                  ))}
                </ul>
              </div>
            )}
            <fieldset disabled={proses} className="min-w-0">
              <legend className="sr-only">Rincian pesanan</legend>
              <div className="susunan-belanja">
                <div className="grid min-w-0 gap-4">
                  <Kartu>
                    <fieldset id="pilihan-penerimaan" tabIndex={-1} className="min-w-0">
                      <legend className="mb-2 text-xl font-bold text-brand-900">Cara menerima pesanan</legend>
                      <div className="grid-form">
                        {pilihanTerima.map(({ id, label, Ikon }) => (
                          <label key={id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-kontrol border border-sekunder px-2 py-1 text-sm leading-tight font-semibold has-checked:border-brand-700 has-checked:bg-brand-50 has-checked:text-brand-900 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700 sm:px-3">
                            <input
                              className="sr-only"
                              id={`cara-${id}`}
                              name="cara"
                              type="radio"
                              value={id}
                              checked={cara === id}
                              aria-describedby={cara === id ? "info-cara" : undefined}
                              onChange={() => ubah(pilihCaraTerimaToko, id)}
                            />
                            {cara === id ? <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-brand-700" /> : <Ikon aria-hidden="true" className="size-5 shrink-0 text-brand-700" />}{label}
                          </label>
                        ))}
                      </div>
                      <div id="info-cara" className="mt-2">
                        {galat.minimum ? (
                          <LencanaStatus jenis="galat" role="alert">{galat.minimum}</LencanaStatus>
                        ) : cara === "antar" ? (
                          pengantaran.minimumAntar > 0 && <LencanaStatus jenis="peringatan">Belanja antar minimal {rupiah(pengantaran.minimumAntar)}.</LencanaStatus>
                        ) : (
                          <div className="grid gap-1 text-sm text-sekunder">
                            <p>Ambil pesanan selama toko buka, pukul {jamBuka}-{jamTutup} WIB. Tidak ada minimum belanja.</p>
                            {pengantaran.alamatToko && <p className="break-words">{pengantaran.namaToko} · {pengantaran.alamatToko}</p>}
                          </div>
                        )}
                      </div>
                      {jadwal?.tutup && (
                        <p className="mt-2 flex items-start gap-2 text-sm text-peringatan">
                          <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                          Toko sedang tutup. Pesanan tetap bisa dibuat dan diproses {jadwal.besok ? "besok" : "hari ini"} pukul {jamBuka} WIB.
                        </p>
                      )}
                    </fieldset>
                  </Kartu>
                  <Kartu>
                    <h2 className="mb-2 font-bold text-brand-900">Data pembeli</h2>
                    <div className="grid-form">
                      <Input id="checkout-nama" label="Nama penerima" autoComplete="name" required value={nama} galat={galatKirim.nama} onChange={(e) => ubah(setNama, e.target.value)} />
                      <Input id="checkout-telepon" label="Nomor HP" autoComplete="tel" type="tel" required value={telepon} galat={galatKirim.telepon} onChange={(e) => ubah(setTelepon, e.target.value)} />
                      {cara === "antar" && (
                        <>
                          <div>
                            <label className="mb-1 block font-semibold" htmlFor="checkout-wilayah">Wilayah</label>
                            <select id="checkout-wilayah" required className={gayaInput} value={wilayah}
                              aria-invalid={Boolean(galatWilayah)} aria-describedby={galatWilayah ? "galat-wilayah" : undefined}
                              onChange={(e) => ubah(setWilayah, e.target.value)}>
                              <option value="">Pilih wilayah</option>
                              {pengantaran.zona.map((zona) => (
                                <optgroup key={zona.id} label={zona.nama}>
                                  {zona.wilayah.map((nama) => <option key={nama} value={nama}>{nama}</option>)}
                                </optgroup>
                              ))}
                            </select>
                            <GalatKolom id="galat-wilayah">{galatWilayah}</GalatKolom>
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold" htmlFor="checkout-alamat">Alamat lengkap</label>
                            <textarea id="checkout-alamat" required rows={2} autoComplete="street-address"
                              className={gayaInput} value={alamat}
                              aria-invalid={Boolean(galatKirim.alamat)} aria-describedby={galatKirim.alamat ? "galat-alamat" : undefined}
                              onChange={(e) => ubah(setAlamat, e.target.value)} />
                            <GalatKolom id="galat-alamat">{galatKirim.alamat}</GalatKolom>
                          </div>
                        </>
                      )}
                    </div>
                  </Kartu>
                  <Kartu>
                    <h2 className="mb-2 font-bold text-brand-900">Pembayaran</h2>
                    <label className="mb-1 block font-semibold" htmlFor="checkout-pembayaran">Metode pembayaran</label>
                    <select id="checkout-pembayaran" className={gayaInput} value={pembayaran}
                      aria-invalid={Boolean(galatKirim.pembayaran)} aria-describedby={galatKirim.pembayaran ? "galat-pembayaran" : undefined}
                      onChange={(e) => ubah(setPembayaran, e.target.value as MetodePembayaran)}>
                      <option value="cod">COD · Bayar saat terima</option>
                      <option value="transfer_manual">Transfer manual (simulasi)</option>
                      <option value="midtrans">Pembayaran online (simulasi)</option>
                    </select>
                    <GalatKolom id="galat-pembayaran">{galatKirim.pembayaran}</GalatKolom>
                  </Kartu>
                </div>
                <aside aria-labelledby="checkout-ringkasan" className="rounded-kartu border border-brand-200 bg-brand-50 p-4">
                  <h2 id="checkout-ringkasan" className="mb-3 font-bold text-brand-900">Ringkasan pesanan</h2>
                  <div className="mb-3 flex flex-wrap items-end gap-2">
                    <div className="min-w-0 flex-[4_1_12rem]">
                      <Input id="checkout-voucher" label="Kode voucher" value={drafVoucher} galat={galat.voucher}
                        autoComplete="off" autoCapitalize="characters" placeholder="Masukkan kode"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            pakaiVoucher();
                          }
                        }}
                        onChange={(e) => {
                          ubah(setDrafVoucher, e.target.value);
                          if (voucher) setVoucher("");
                        }} />
                    </div>
                    <Tombol varian="sekunder" className="flex-[1_1_4.5rem]" onClick={pakaiVoucher} disabled={Boolean(voucher && !aktif)}>Pakai</Tombol>
                  </div>
                  {voucher && ringkasan && !galat.voucher && !galat.barang && (
                    <p role="status" className="mb-3 text-sm font-semibold text-brand-700">Voucher {voucher} dipakai.</p>
                  )}
                  {galat.barang && <p role="alert" className="mb-3 text-sm text-galat">{galat.barang}</p>}
                  {!aktif && <p role="status" className="mb-2 text-sm text-sekunder">Menghitung ringkasan…</p>}
                  {aktif && !ringkasan && (
                    <div className="mb-3">
                      <p role="alert" className="mb-2 text-sm text-galat">{galat.umum}</p>
                      <Tombol varian="sekunder" onClick={() => setUlangan((x) => x + 1)}>Coba lagi</Tombol>
                    </div>
                  )}
                  <dl className="grid gap-2" aria-live="polite" aria-busy={!aktif}>
                    <BarisRingkasan label="Subtotal">{ringkasan ? rupiah(ringkasan.subtotal) : "—"}</BarisRingkasan>
                    {ringkasan && ringkasan.diskonPromo > 0 && (
                      <BarisRingkasan label="Hemat promo (sudah termasuk di subtotal)">{rupiah(ringkasan.diskonPromo)}</BarisRingkasan>
                    )}
                    <BarisRingkasan label="Potongan voucher">{ringkasan ? `${ringkasan.potongan ? "- " : ""}${rupiah(ringkasan.potongan)}` : "—"}</BarisRingkasan>
                    <BarisRingkasan label="Ongkir (sudah termasuk biaya layanan)">
                      {ringkasan?.gratisOngkir ? <span className="text-brand-700">Gratis</span> :
                        ringkasan?.ongkir != null ? rupiah(ringkasan.ongkir) : ringkasan ? "Pilih wilayah" : "—"}
                    </BarisRingkasan>
                    <div className="mt-1 flex justify-between gap-2 border-t border-garis pt-2 font-bold">
                      <dt>Total</dt>
                      <dd className="text-harga text-brand-900">{ringkasan?.total != null ? rupiah(ringkasan.total) : "—"}</dd>
                    </div>
                  </dl>
                  {ringkasan?.gratisOngkir && (
                    <p className="mt-2 text-sm text-brand-700">Gratis ongkir untuk subtotal di atas {rupiah(pengantaran.ambangGratisOngkir)}.</p>
                  )}
                  {ringkasan && !bisaKirim && (galat.minimum || (cara === "antar" && !wilayah)) && (
                    <p className="mt-3 rounded-kontrol bg-latar-peringatan p-3 text-sm font-semibold text-peringatan">
                      {galat.minimum || "Pilih wilayah untuk menghitung ongkir dan total pesanan."}
                      <a href={galat.minimum ? "#pilihan-penerimaan" : "#checkout-wilayah"} className="flex min-h-11 items-center text-brand-800 underline">
                        {galat.minimum ? "Ubah cara menerima" : "Pilih wilayah"}
                      </a>
                    </p>
                  )}
                  <Tombol type="submit" memuat={proses} disabled={!bisaKirim} className="mt-4 w-full">
                    {proses ? "Menyimpan pesanan…" : "Buat Pesanan"}
                  </Tombol>
                </aside>
              </div>
            </fieldset>
          </form>
        )}
      </main>
      <FooterToko pengaturanCheckout={pengantaran} />
      <NavigasiPonsel halaman="checkout" jumlah={jumlah} />
    </div>
  );
}
