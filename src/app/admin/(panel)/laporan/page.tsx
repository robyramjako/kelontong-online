import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarDays, ChartNoAxesColumn, CircleCheck } from "lucide-react";
import { KeadaanKosongAdmin } from "@/components/admin/keadaan-kosong";
import { Input, Kartu, Tombol } from "@/components/ui/dasar";
import { formatJumlah, rupiah } from "@/lib/produk";
import { hitungLaporan, rentangLaporan } from "@/server/laporan";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Laporan penjualan", robots: { index: false } };

function teks(nilai: string | string[] | undefined) {
  return Array.isArray(nilai) ? nilai[0] : nilai;
}

export default async function LaporanPage({ searchParams }: PageProps<"/admin/laporan">) {
  await wajibSesiAdmin();
  const query = await searchParams;
  const { dari, sampai, galat } = rentangLaporan(teks(query.dari), teks(query.sampai));

  return (
    <>
      <h1 className="mb-4 font-bold text-brand-900">Laporan penjualan</h1>
      <Kartu className="mb-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-brand-900">
          <CalendarDays aria-hidden="true" className="size-5" />Tanggal pesanan selesai (WIB)
        </h2>
        <form action="/admin/laporan" method="get" className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Input id="laporan-dari" name="dari" label="Dari tanggal" type="date" defaultValue={dari} required aria-invalid={!!galat} aria-describedby={galat ? "galat-rentang" : undefined} />
          <Input id="laporan-sampai" name="sampai" label="Sampai tanggal" type="date" defaultValue={sampai} required aria-invalid={!!galat} aria-describedby={galat ? "galat-rentang" : undefined} />
          <Tombol type="submit">Tampilkan</Tombol>
          {galat && <p id="galat-rentang" role="alert" className="font-semibold text-galat col-span-full">{galat}</p>}
        </form>
      </Kartu>
      {!galat && (
        <Suspense fallback={
          <div role="status" className="grid gap-3">
            <p className="text-sekunder">Memuat laporan penjualan…</p>
            <div aria-hidden="true" className="h-24 rounded-kartu bg-brand-50 motion-safe:animate-pulse" />
          </div>
        }>
          <IsiLaporan dari={dari} sampai={sampai} />
        </Suspense>
      )}
    </>
  );
}

async function IsiLaporan({ dari, sampai }: { dari: string; sampai: string }) {
  const laporan = await hitungLaporan(dari, sampai).catch(() => null);
  if (!laporan) return (
    <Kartu>
      <p role="alert" className="font-semibold text-galat">Laporan belum bisa dimuat.</p>
      <form action="/admin/laporan" method="get" className="mt-3">
        <input type="hidden" name="dari" value={dari} />
        <input type="hidden" name="sampai" value={sampai} />
        <Tombol type="submit" varian="sekunder">Coba lagi</Tombol>
      </form>
    </Kartu>
  );

  return (
    <>
      <dl className="mb-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-kartu border border-brand-200 bg-brand-100 p-4 text-brand-900">
          <dt className="flex items-center gap-2 text-sm font-bold"><ChartNoAxesColumn aria-hidden="true" className="size-4" />Total penjualan</dt>
          <dd className="mt-1">
            <span className="block text-2xl font-bold break-words tabular-nums">{rupiah(laporan.total)}</span>
            <span className="mt-1 block text-sm text-sekunder">Setelah potongan voucher dan termasuk ongkir.</span>
          </dd>
        </div>
        <div className="rounded-kartu border border-madu bg-krem p-4 text-brand-900">
          <dt className="flex items-center gap-2 text-sm font-bold"><CircleCheck aria-hidden="true" className="size-4" />Pesanan selesai</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums">{formatJumlah(laporan.jumlah)}</dd>
        </div>
      </dl>
      <section aria-labelledby="laporan-rincian">
        <h2 id="laporan-rincian" className="mb-3 font-bold text-brand-900">Penjualan per produk dan paket</h2>
        {laporan.jumlah === 0 ? (
          <KeadaanKosongAdmin ikon={ChartNoAxesColumn} judul="Belum ada pesanan selesai pada rentang ini." pesan="Pilih rentang tanggal lain untuk melihat penjualan." />
        ) : laporan.baris.length === 0 ? (
          <KeadaanKosongAdmin ikon={ChartNoAxesColumn} judul="Tidak ada rincian barang untuk pesanan pada rentang ini." />
        ) : (
          <div className="min-w-0 rounded-kartu border border-garis bg-permukaan shadow-kartu">
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">Jumlah barang dan nilai dari rincian produk dan paket yang terjual</caption>
              <thead className="bg-brand-100 text-brand-900">
                <tr>
                  <th scope="col" className="w-2/5 rounded-tl-kartu px-2 py-3 text-left sm:px-4">Nama</th>
                  <th scope="col" className="w-1/4 px-2 py-3 text-right sm:px-4">Jumlah</th>
                  <th scope="col" className="rounded-tr-kartu px-2 py-3 text-right sm:px-4">Nilai barang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garis">
                {laporan.baris.map((baris) => (
                  <tr key={baris.id}>
                    <th scope="row" className="px-2 py-3 text-left align-top break-words sm:px-4">
                      {baris.nama}<span className="block text-xs font-normal text-sekunder">{baris.jenis}</span>
                    </th>
                    <td className="px-2 py-3 text-right align-top break-words tabular-nums sm:px-4">{formatJumlah(baris.qty)} {baris.satuan}</td>
                    <td className="px-2 py-3 text-right align-top font-semibold break-words tabular-nums sm:px-4">{rupiah(baris.nilai)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-garis px-3 py-2 text-sm text-sekunder sm:px-4">Nilai barang diambil dari rincian pesanan sebelum potongan voucher dan ongkir.</p>
          </div>
        )}
      </section>
    </>
  );
}
