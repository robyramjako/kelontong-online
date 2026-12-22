"use client";

import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kartu, LencanaStatus, Tombol } from "@/components/ui/dasar";
import { useRiwayatPesanan } from "@/lib/riwayat-pesanan";
import { labelStatus, type RingkasPesanan, type StatusPesanan } from "@/lib/pesanan";
import { rupiah } from "@/lib/produk";
import { BeliLagi } from "./beli-lagi";

const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
const gayaTautan = "inline-flex min-h-11 items-center rounded-kontrol bg-brand-600 px-4 font-semibold text-white hover:bg-brand-700";

export function LencanaPesanan({ status }: { status: StatusPesanan }) {
  const jenis = status === "dibatalkan" ? "galat" : status === "menunggu_pembayaran" ? "peringatan" : "sukses";
  return <LencanaStatus jenis={jenis}>{labelStatus[status]}</LencanaStatus>;
}

export function DaftarPesanan() {
  const tokens = useRiwayatPesanan();
  const permintaan = tokens?.length ? JSON.stringify({ tokens }) : null;
  const [ulang, setUlang] = useState(0);
  const [hasil, setHasil] = useState<{ permintaan: string; ulang: number; daftar?: RingkasPesanan[] } | null>(null);
  const aktif = hasil?.permintaan === permintaan && hasil.ulang === ulang ? hasil : null;
  const kosong = tokens?.length === 0 || aktif?.daftar?.length === 0;

  useEffect(() => {
    if (!permintaan) return;
    const kontrol = new AbortController();
    void fetch("/api/pesanan/riwayat", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: permintaan, signal: kontrol.signal,
    }).then(async (respons) => {
      if (!respons.ok) throw new Error("Gagal memuat daftar");
      const { pesanan } = await respons.json() as { pesanan: RingkasPesanan[] };
      if (!kontrol.signal.aborted) setHasil({ permintaan, ulang, daftar: pesanan });
    }).catch(() => {
      if (!kontrol.signal.aborted) setHasil({ permintaan, ulang });
    });
    return () => kontrol.abort();
  }, [permintaan, ulang]);

  return (
    <>
      <h1 className="mt-2 mb-4 font-bold text-brand-900">Pesanan di perangkat ini</h1>
      <p className="mb-5 text-sekunder">Lihat status pesanan atau beli kembali barang yang pernah dipesan.</p>
      {kosong ? (
        <Kartu className="pesan-belanja">
          <ReceiptText aria-hidden="true" className="mb-3 size-9 text-brand-700" />
          <h2 className="font-bold text-brand-900">Belum ada pesanan</h2>
          <p className="mt-2 mb-4 text-sekunder">Pilih barang dari katalog untuk mulai belanja.</p>
          <Link href="/" className={gayaTautan}>Lihat katalog</Link>
        </Kartu>
      ) : !aktif ? (
        <p role="status">Memuat daftar pesanan…</p>
      ) : !aktif.daftar ? (
        <Kartu className="pesan-belanja">
          <p role="alert" className="mb-3 text-galat">Daftar pesanan belum bisa dimuat.</p>
          <Tombol varian="sekunder" onClick={() => setUlang((x) => x + 1)}>Coba lagi</Tombol>
        </Kartu>
      ) : (
        <ul className="grid gap-3" aria-label="Daftar pesanan perangkat ini">
          {aktif.daftar.map((p) => (
            <li key={p.token}>
              <Kartu className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <h2 className="mb-1 text-base font-bold text-brand-900">{p.kode}</h2>
                  <p className="mb-2 text-sm text-sekunder"><time dateTime={p.createdAt}>{tanggal.format(new Date(p.createdAt))}</time> · {p.type === "antar" ? "Antar ke rumah" : "Ambil di toko"}</p>
                  <LencanaPesanan status={p.status} />
                </div>
                <div className="grid gap-2 sm:justify-items-end">
                  <p className="text-harga font-bold text-brand-900">{rupiah(p.total)}</p>
                  <div className="flex flex-wrap items-start gap-2">
                    <Link href={`/pesanan/${p.token}`} className={gayaTautan}>Lihat status</Link>
                    <BeliLagi token={p.token} />
                  </div>
                </div>
              </Kartu>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
