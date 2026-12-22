"use client";

import { Check, Circle, Clock3, MapPin, Store, Truck, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { LangkahBelanja } from "@/components/toko/langkah-belanja";
import { Dialog } from "@/components/ui/dialog";
import { Kartu, Tombol } from "@/components/ui/dasar";
import type { RekeningTransfer } from "@/lib/pengaturan-toko";
import { perubahanPesananChannel } from "@/lib/admin-pesanan";
import { BATAS_BUKTI, bisaBatal, jenisBuktiTransfer, jenisBuktiValid, labelStatus, pesanBuktiTerlaluBesar, pesanFormatBukti, type DetailPesanan, type StatusPesanan } from "@/lib/pesanan";
import { formatJumlah, rupiah } from "@/lib/produk";
import { BeliLagi } from "./beli-lagi";

const indeksStatus: Record<StatusPesanan, number> = {
  menunggu_pembayaran: 0, baru: 0, diproses: 1, diantar: 2, siap_diambil: 2, selesai: 3, dibatalkan: -1,
};
const waktuWib = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta",
});
const metode = { cod: "Bayar saat terima", transfer_manual: "Transfer manual", midtrans: "Pembayaran online simulasi" };

function Perjalanan({ p }: { p: DetailPesanan }) {
  const indeks = indeksStatus[p.status];
  const labels = ["Pesanan diterima", "Diproses", p.type === "antar" ? "Sedang diantar" : "Siap diambil", "Selesai"];
  const tanggal = [p.createdAt, indeks === 1 ? p.updatedAt : null, indeks === 2 ? p.updatedAt : null, p.completedAt];
  return (
    <Kartu>
      <h2 className="mb-3 font-bold text-brand-900">Perjalanan pesanan</h2>
      {indeks < 0 ? (
        <p className="flex items-center gap-2 text-galat"><X aria-hidden="true" className="size-5" />Perjalanan berhenti karena pesanan dibatalkan.</p>
      ) : (
        <ol className="ml-3 border-l border-brand-200">
          {labels.map((label, i) => {
            const aktif = i === indeks;
            const selesai = i < indeks || p.status === "selesai";
            const Ikon = selesai ? Check : aktif ? (i === 2 && p.type === "antar" ? Truck : Clock3) : Circle;
            return (
              <li key={label} aria-current={aktif ? "step" : undefined} className="relative min-h-14 pb-3 pl-7 last:pb-0">
                <span className={`absolute top-0 -left-4 grid size-8 place-items-center rounded-kontrol ${aktif ? "bg-brand-200 text-brand-900" : selesai ? "bg-brand-100 text-brand-700" : "bg-latar text-sekunder"}`}>
                  <Ikon aria-hidden="true" className="size-4" />
                </span>
                <p className={`font-semibold ${aktif ? "text-brand-700" : "text-utama"}`}>{label}</p>
                {i === 0 && p.status === "menunggu_pembayaran" ? (
                  <p className="text-xs text-peringatan">Menunggu pembayaran</p>
                ) : tanggal[i] ? (
                  <p className="text-xs text-sekunder"><time dateTime={tanggal[i]!}>{waktuWib.format(new Date(tanggal[i]!))} WIB</time></p>
                ) : !selesai && !aktif ? (
                  <p className="text-xs text-sekunder">Belum dimulai</p>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </Kartu>
  );
}

export function StatusPesananView({
  awal, jamBuka, jamTutup, alamatToko, rekening,
}: { awal: DetailPesanan; jamBuka: string; jamTutup: string; alamatToko?: string | null; rekening?: RekeningTransfer }) {
  const [p, setPesanan] = useState(awal);
  const [dialog, setDialog] = useState(false);
  const [proses, setProses] = useState<"batal" | "bayar" | "bukti" | null>(null);
  const [galat, setGalat] = useState("");
  const [galatBukti, setGalatBukti] = useState("");
  const [pembaruan, setPembaruan] = useState<"galat" | "memuat" | null>(null);
  const [ulangan, setUlangan] = useState(0);
  const [pesan, setPesan] = useState("");
  const [berkas, setBerkas] = useState<File | null>(null);
  const endpoint = `/api/pesanan/${encodeURIComponent(p.token)}`;
  const final = p.status === "selesai" || p.status === "dibatalkan";
  const bayarAktif = p.status === "menunggu_pembayaran" && p.paymentStatus === "belum_dibayar";
  const antar = p.type === "antar";
  const siapDiambil = !antar && p.status === "siap_diambil";
  const IkonCara = antar ? Truck : Store;

  useEffect(() => {
    if (final || proses) return;
    const kontrol = new AbortController();
    function muatStatus() {
      void fetch(endpoint, { cache: "no-store", signal: kontrol.signal })
        .then(async (respons) => {
          if (respons.status === 404 && !kontrol.signal.aborted) { window.location.reload(); return; }
          if (!respons.ok) throw new Error("Status belum bisa dimuat");
          const { pesanan } = await respons.json() as { pesanan: DetailPesanan };
          if (!kontrol.signal.aborted) {
            setPesanan((lama) => pesanan.updatedAt >= lama.updatedAt ? pesanan : lama);
            setPembaruan(null);
          }
        }).catch(() => {
          if (!kontrol.signal.aborted) setPembaruan("galat");
        });
    }
    const periksaJikaTerlihat = () => {
      if (document.visibilityState === "visible") muatStatus();
    };
    if (ulangan) muatStatus();
    const timer = window.setInterval(periksaJikaTerlihat, 30_000);
    const kanal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(perubahanPesananChannel);
    kanal?.addEventListener("message", muatStatus);
    document.addEventListener("visibilitychange", periksaJikaTerlihat);
    return () => {
      kanal?.close();
      document.removeEventListener("visibilitychange", periksaJikaTerlihat);
      kontrol.abort();
      window.clearInterval(timer);
    };
  }, [endpoint, final, proses, ulangan]);

  async function lakukan(aksi: "batal" | "bayar" | "bukti", upload?: FormData) {
    if (proses) return;
    setProses(aksi);
    setGalat("");
    if (aksi === "bukti") setGalatBukti("");
    setPesan("");
    try {
      const respons = await fetch(endpoint, upload
        ? { method: "POST", body: upload }
        : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi }) });
      const data = await respons.json() as { pesanan?: DetailPesanan; pesan?: string };
      if (!respons.ok || !data.pesanan) {
        if (respons.status === 409) {
          const kini = await fetch(endpoint, { cache: "no-store" });
          if (kini.ok) {
            const { pesanan } = await kini.json() as { pesanan: DetailPesanan };
            setPesanan(pesanan);
            if (aksi === "batal" && !bisaBatal(pesanan.status)) setDialog(false);
          }
        }
        throw new Error(data.pesan ?? "Perubahan belum bisa disimpan. Coba lagi.");
      }
      setPesanan(data.pesanan);
      if (aksi === "batal") setDialog(false);
      if (aksi === "bukti") setBerkas(null);
      setPesan(aksi === "batal" ? "Pesanan berhasil dibatalkan." :
        aksi === "bayar" ? "Pembayaran simulasi berhasil." : "Bukti berhasil diunggah. Menunggu verifikasi toko.");
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "Perubahan belum bisa disimpan. Coba lagi.";
      if (aksi === "bukti") setGalatBukti(pesan);
      else setGalat(pesan);
    } finally {
      setProses(null);
    }
  }

  function unggah(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!berkas || !berkas.size || (berkas.type && berkas.type !== "application/octet-stream" && !jenisBuktiValid(berkas.type))) {
      setGalatBukti(pesanFormatBukti);
      return;
    }
    if (berkas.size > BATAS_BUKTI) {
      setGalatBukti(pesanBuktiTerlaluBesar);
      return;
    }
    const form = new FormData();
    form.set("bukti", berkas);
    void lakukan("bukti", form);
  }

  return (
    <>
      <LangkahBelanja aktif="Status" />
      <h1 className={`mt-5 font-bold text-brand-900 ${siapDiambil ? "mb-5" : "mb-2"}`}>Status pesanan</h1>
      {!siapDiambil && <p className="mb-5 font-semibold text-sekunder">{p.kode}</p>}
      <div className="grid items-start gap-4 min-[56rem]:grid-cols-[minmax(0,1.52fr)_minmax(16rem,1fr)] min-[56rem]:gap-7">
        <div className="grid min-w-0 gap-4">
          <section aria-live="polite" aria-atomic="true" className={`flex items-start gap-3 rounded-kartu border p-4 ${p.status === "dibatalkan" ? "border-galat bg-latar-galat text-galat" : "border-brand-200 bg-brand-100 text-brand-900"}`}>
            <span className="grid size-11 shrink-0 place-items-center rounded-kontrol bg-permukaan/55">
              {p.status === "dibatalkan" ? <X aria-hidden="true" className="size-5" /> : <IkonCara aria-hidden="true" className="size-5" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-bold">{labelStatus[p.status]}</h2>
              {siapDiambil && (
                <dl className="mt-2 grid gap-2 text-sm">
                  <div>
                    <dt className="text-sekunder">Kode pesanan</dt>
                    <dd className="font-bold break-words">{p.kode}</dd>
                  </div>
                  <div>
                    <dt className="text-sekunder">Alamat toko</dt>
                    <dd className="break-words">{alamatToko || "Alamat toko belum dicantumkan."}</dd>
                  </div>
                </dl>
              )}
              {p.estimatedAt && !final && !siapDiambil && (
                <p className="mt-1 font-semibold">Estimasi {antar ? "tiba" : "siap diambil"} pukul <time dateTime={p.estimatedAt}>{waktuWib.format(new Date(p.estimatedAt))} WIB</time></p>
              )}
              {p.cancelReason && <p className="mt-1 break-words">Alasan pembatalan: {p.cancelReason}</p>}
              {!p.estimatedAt && !final && !siapDiambil && <p className="mt-1 text-sm text-sekunder">Estimasi {antar ? "tiba" : "siap diambil"} belum tersedia.</p>}
              <p className="mt-2 text-sm text-sekunder">{antar ? "Antar ke rumah" : "Ambil di toko"} · {metode[p.paymentMethod]}</p>
              {p.placedOutsideHours && (p.status === "baru" || p.status === "menunggu_pembayaran") && (
                <p className="mt-2 text-sm">Pesanan masuk di luar jam buka dan diproses saat toko buka berikutnya.</p>
              )}
            </div>
          </section>
          {!final && pembaruan && (
            <Kartu>
              {pembaruan === "galat" ? (
                <>
                  <p role="alert" className="mb-2 text-galat">Belum bisa memeriksa status terbaru. Status terakhir masih tampil.</p>
                  <Tombol varian="sekunder" onClick={() => { setPembaruan("memuat"); setUlangan((n) => n + 1); }}>Coba lagi</Tombol>
                </>
              ) : <p role="status" className="text-sekunder">Memeriksa status terbaru…</p>}
            </Kartu>
          )}
          <Perjalanan p={p} />
          <Kartu>
            <h2 className="mb-3 font-bold text-brand-900">Rincian barang</h2>
            <ul className="divide-y divide-garis">
              {p.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-2">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-sekunder">{formatJumlah(Number(item.qty))} {item.unit} × {rupiah(item.unitPrice)}</p>
                  </div>
                  <p className="shrink-0 font-semibold">{rupiah(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </Kartu>
        </div>
        <div className="grid min-w-0 gap-4">
          <Kartu>
            <h2 className="mb-3 font-bold text-brand-900">{antar ? "Detail pengantaran" : "Detail pengambilan"}</h2>
            <div className="flex items-start gap-2">
              {antar ? <MapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand-700" /> : <Store aria-hidden="true" className="mt-1 size-5 shrink-0 text-brand-700" />}
              <div>
                <p className="font-bold">{antar ? p.areaName : "Kelontong Online"}</p>
                <p className="text-sm text-sekunder">{antar ? p.address : `Ambil selama toko buka, pukul ${jamBuka.replace(":", ".")}-${jamTutup.replace(":", ".")} WIB.`}</p>
                <p className="mt-1 text-sm text-sekunder">Penerima {p.customerName}</p>
              </div>
            </div>
            <dl className="mt-3 grid gap-1 border-t border-garis pt-2 text-sm">
              <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{rupiah(p.subtotal)}</dd></div>
              {p.discount > 0 && <div className="flex justify-between gap-2"><dt>Potongan</dt><dd>- {rupiah(p.discount)}</dd></div>}
              <div className="flex justify-between gap-2"><dt>Ongkir</dt><dd>{rupiah(p.shippingFee)}</dd></div>
              <div className="mt-1 flex justify-between gap-2 font-bold"><dt>Total pesanan</dt><dd className="text-harga text-brand-900">{rupiah(p.total)}</dd></div>
            </dl>
          </Kartu>
          {p.status !== "dibatalkan" && (
            <Kartu>
              <h2 className="mb-2 font-bold text-brand-900">Pembayaran</h2>
              {p.paymentStatus === "lunas" ? (
                <p role="status" className="text-brand-700">{p.paymentMethod === "transfer_manual" && p.statusBukti === "diterima"
                  ? "Bukti transfer diterima. Pembayaran lunas." : "Pembayaran lunas."}</p>
              ) : p.paymentMethod === "cod" ? (
                <p className="text-sekunder">Bayar {rupiah(p.total)} saat pesanan diterima{antar ? "." : " atau diambil di toko."}</p>
              ) : p.paymentMethod === "midtrans" && bayarAktif ? (
                <>
                  <p className="mb-3 text-sekunder">Pembayaran online simulasi sebesar {rupiah(p.total)}.</p>
                  <Tombol memuat={proses === "bayar"} disabled={proses !== null} onClick={() => void lakukan("bayar")}>Bayar Sekarang</Tombol>
                </>
              ) : p.paymentMethod === "transfer_manual" && (bayarAktif || p.paymentStatus === "menunggu_verifikasi") ? (
                <>
                  {bayarAktif ? (
                    <>
                      <p className="text-sm text-sekunder">Rekening simulasi</p>
                      {rekening && <p className="font-semibold break-words">{rekening.bank} {rekening.nomor} · a.n. {rekening.atasNama}</p>}
                      <p className="mt-1 mb-3">Nominal {rupiah(p.total)}</p>
                      {p.statusBukti === "ditolak" && (
                        <p role="alert" className="mb-3 text-sm font-semibold text-galat">Bukti transfer ditolak. Unggah bukti baru untuk melanjutkan.</p>
                      )}
                      <form onSubmit={unggah}>
                        <label htmlFor="bukti-transfer" className="block font-semibold">Bukti transfer</label>
                        <p className="mb-2 text-sm text-sekunder" id="info-bukti">JPG, PNG, atau PDF, maksimal 2 MB.</p>
                        <input id="bukti-transfer" aria-describedby={galatBukti ? "info-bukti galat-bukti" : "info-bukti"} aria-invalid={!!galatBukti} type="file" accept={jenisBuktiTransfer.join(",")}
                          className="block w-full min-w-0 rounded-kontrol border border-sekunder p-2 text-sm aria-invalid:border-galat"
                          onChange={(event) => { setGalatBukti(""); setBerkas(event.target.files?.[0] ?? null); }} />
                        {galatBukti && <p role="alert" id="galat-bukti" className="mt-2 text-sm text-galat">{galatBukti}</p>}
                        <Tombol type="submit" memuat={proses === "bukti"} disabled={proses !== null} className="mt-3 w-full sm:w-fit">Unggah bukti</Tombol>
                      </form>
                    </>
                  ) : <p role="status" className="text-peringatan">Bukti transfer menunggu verifikasi toko.</p>}
                </>
              ) : <p className="text-sekunder">{metode[p.paymentMethod]} · Pembayaran belum selesai.</p>}
            </Kartu>
          )}
          <div className="grid justify-items-start gap-2">
            <BeliLagi token={p.token} />
            {bisaBatal(p.status) ? (
              <Dialog terbuka={dialog} onTerbuka={(nilai) => { if (proses !== "batal") { setDialog(nilai); setGalat(""); } }}
                judul="Batalkan Pesanan?" deskripsi={`Pesanan ${p.kode} akan dibatalkan dan barangnya dikembalikan ke stok.`}
                pemicu={<Tombol varian="sekunder" className="text-galat">Batalkan Pesanan</Tombol>}>
                {galat && <p role="alert" className="mb-3 text-sm text-galat">{galat}</p>}
                <div className="flex flex-wrap gap-2">
                  <Tombol varian="sekunder" disabled={proses !== null} onClick={() => setDialog(false)}>Kembali</Tombol>
                  <Tombol memuat={proses === "batal"} className="border-galat bg-galat enabled:hover:bg-galat/90" onClick={() => void lakukan("batal")}>Ya, batalkan pesanan</Tombol>
                </div>
              </Dialog>
            ) : p.status !== "dibatalkan" && (
              <p className="text-sm text-sekunder">Pesanan sudah diproses, hubungi toko bila perlu mengubah.</p>
            )}
            <Link href="/" className="inline-flex min-h-11 items-center rounded-kontrol border border-brand-700 px-4 font-semibold text-brand-700 hover:bg-brand-50">Kembali ke katalog</Link>
            {galat && (!dialog || !bisaBatal(p.status)) && <p role="alert" className="text-sm text-galat">{galat}</p>}
            <p role="status" className="text-sm font-semibold text-brand-700">{pesan}</p>
          </div>
        </div>
      </div>
    </>
  );
}
