import type { Metadata } from "next";
import { Archive, Clock3, SearchX } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { KeadaanKosongAdmin } from "@/components/admin/keadaan-kosong";
import { LencanaPesanan } from "@/components/admin/lencana-pesanan";
import { Input, Kartu, LencanaStatus, Tombol } from "@/components/ui/dasar";
import { filterPesananAdmin, jamWib, kueriPesananAdmin, labelPembayaran, selesaiDitangani, statusFilterAdmin, tanggalWib } from "@/lib/admin-pesanan";
import { rupiah } from "@/lib/produk";
import { labelStatus } from "@/lib/pesanan";
import { batasArsipAdmin, daftarPesananAdmin, type BarisDashboardAdmin } from "@/server/data-pesanan";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Dasbor pesanan", robots: { index: false } };

const bagian = {
  aktif: { id: "pesanan-aktif", judul: "Perlu ditangani", Ikon: Clock3, gaya: "border-madu bg-krem" },
  arsip: { id: "arsip-pesanan", judul: "Arsip pesanan", Ikon: Archive, gaya: "border-brand-200 bg-brand-100" },
};

function GrupPesanan({ jenis, daftar, kueri }: { jenis: keyof typeof bagian; daftar: BarisDashboardAdmin[]; kueri: string }) {
  const { id, judul, Ikon } = bagian[jenis];
  const arsip = jenis === "arsip";
  return (
    <section aria-labelledby={id} className="@container flex min-w-0 flex-col gap-3 rounded-kartu border border-garis bg-permukaan p-4 shadow-kartu">
      <div>
        <h2 id={id} className="font-bold text-brand-900">{judul}</h2>
        {arsip && <p className="mt-1 text-sm text-sekunder">Hingga {batasArsipAdmin} pesanan selesai dan dibatalkan terbaru.</p>}
      </div>
      {!daftar.length ? (
        <KeadaanKosongAdmin ikon={Ikon} judul={arsip ? "Arsip masih kosong" : "Tidak ada pesanan yang perlu ditangani"}
          pesan={kueri ? "Tidak ada pesanan di bagian ini yang cocok dengan filter." : arsip
            ? "Pesanan yang selesai atau dibatalkan akan muncul di sini."
            : "Pesanan yang masih berjalan akan muncul di sini."} />
      ) : (
        <ul className="grid gap-3">
          {daftar.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/pesanan/${encodeURIComponent(p.id)}${kueri}`}
                className="grid min-w-0 grid-cols-2 items-start gap-x-2 gap-y-3 rounded-kartu border border-garis bg-permukaan p-3.5 hover:border-brand-500 hover:bg-brand-50 @min-[38rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <div className="col-span-2 min-w-0 @min-[38rem]:col-span-1">
                  <p className="font-bold text-brand-900">{p.orderCode}</p>
                  <p className="mt-0.5 font-semibold break-words">{p.customerName}</p>
                  <p className="text-sm break-words text-sekunder">{p.type === "antar" ? ["Antar", p.areaName].filter(Boolean).join(" · ") : "Ambil di toko"}</p>
                  <p className="text-sm text-sekunder"><time dateTime={p.createdAt.toISOString()}>{tanggalWib(p.createdAt.toISOString())} · {jamWib(p.createdAt.toISOString())}</time></p>
                </div>
                <div className="flex min-w-0 flex-wrap gap-2 @min-[38rem]:grid @min-[38rem]:justify-items-start">
                  <LencanaPesanan status={p.status} />
                  {p.placedOutsideHours && <LencanaStatus jenis="peringatan">Masuk di luar jam buka</LencanaStatus>}
                  {p.paymentStatus === "menunggu_verifikasi" && <LencanaStatus jenis="peringatan">Bukti menunggu verifikasi</LencanaStatus>}
                  {p.estimatedAt && !selesaiDitangani(p.status) && <p className="basis-full text-sm font-semibold">Estimasi <time dateTime={p.estimatedAt.toISOString()} title={tanggalWib(p.estimatedAt.toISOString())}>{jamWib(p.estimatedAt.toISOString())}</time></p>}
                </div>
                <div className="min-w-0 self-end text-right @min-[38rem]:self-start">
                  <p className="text-lg font-bold break-words text-brand-900">{rupiah(p.total)}</p>
                  <p className="text-sm break-words text-sekunder">{labelPembayaran[p.paymentMethod]}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type FilterAdmin = ReturnType<typeof filterPesananAdmin>;

async function HasilPesanan({ filter, kueri }: { filter: FilterAdmin; kueri: string }) {
  const data = await daftarPesananAdmin(filter).catch(() => null);
  if (!data) return (
    <Kartu className="mt-4">
      <p role="alert" className="font-semibold text-galat">Daftar pesanan belum bisa dimuat.</p>
      <form action="/admin" method="get" className="mt-3">
        {filter.q && <input type="hidden" name="q" value={filter.q} />}
        {filter.status && <input type="hidden" name="status" value={filter.status} />}
        <Tombol type="submit" varian="sekunder">Coba lagi</Tombol>
      </form>
    </Kartu>
  );
  const jumlahHasil = data.aktif.length + data.arsip.length;
  return (
    <>
      <h2 className="mt-6 mb-3 text-base font-semibold text-sekunder">Ringkasan semua pesanan</h2>
      <dl className="grid grid-cols-2 gap-3">
        {[
          { ...bagian.aktif, jumlah: data.perluDitangani },
          { ...bagian.arsip, jumlah: data.jumlahArsip },
        ].map(({ judul, jumlah, gaya, Ikon }) => (
          <div key={judul} className={`grid min-w-0 content-start gap-2 rounded-kartu border p-3 text-brand-900 md:p-4 ${gaya}`}>
            <dt className="flex min-w-0 items-start justify-between gap-2 text-sm font-bold">
              {judul}<Ikon aria-hidden="true" className="size-4 shrink-0 md:size-5" />
            </dt>
            <dd className="text-3xl leading-tight font-bold tabular-nums">{jumlah}</dd>
          </div>
        ))}
      </dl>
      <p role="status" className="mt-4 text-sm text-sekunder">
        {kueri ? `${jumlahHasil} hasil ditampilkan. ` : ""}
        Pesanan terbaru ditampilkan lebih dulu.
      </p>
      {kueri && jumlahHasil === 0 ? (
        <div className="mt-4 flex min-h-64 flex-1 flex-col">
          <KeadaanKosongAdmin ikon={SearchX} judul="Tidak ada pesanan yang cocok"
            pesan="Coba kode atau nama pembeli lain, atau atur ulang filter." />
        </div>
      ) : (
        <div className="mt-4 grid flex-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <GrupPesanan jenis="aktif" daftar={data.aktif} kueri={kueri} />
          <GrupPesanan jenis="arsip" daftar={data.arsip} kueri={kueri} />
        </div>
      )}
    </>
  );
}

export default async function DashboardAdminPage({ searchParams }: PageProps<"/admin">) {
  await wajibSesiAdmin();
  const filter = filterPesananAdmin(await searchParams);
  const kueri = kueriPesananAdmin(filter);
  return (
    <>
      <h1 className="mb-3 font-bold text-brand-900 md:mb-5">Dasbor pesanan</h1>
      <Kartu className="@container">
        <form id="reset-filter-pesanan-admin" action="/admin" method="get" />
        <Form action="/admin" key={kueri} aria-label="Cari dan filter pesanan"
          className="grid items-end gap-3 @min-[47rem]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]">
          <Input id="cari-pesanan-admin" name="q" type="search" label="Kode pesanan atau nama pembeli"
            defaultValue={filter.q} maxLength={100} placeholder="Mis. KLP-7K2M9Q atau Siti" className="placeholder:text-sekunder" />
          <div className="grid min-w-0 gap-1">
            <label htmlFor="status-pesanan-admin" className="font-semibold">Status pesanan</label>
            <select id="status-pesanan-admin" name="status" defaultValue={filter.status ?? ""}
              className="min-h-11 w-full rounded-kontrol border border-sekunder bg-permukaan px-3 py-2">
              <option value="">Semua status</option>
              {statusFilterAdmin.map((status) => <option key={status} value={status}>{labelStatus[status]}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-start">
            <Tombol type="submit">Terapkan</Tombol>
            <Tombol type="submit" form="reset-filter-pesanan-admin" varian="sekunder">Atur ulang</Tombol>
          </div>
        </Form>
      </Kartu>
      <Suspense key={kueri} fallback={
        <div className="mt-6 grid gap-3" role="status">
          <p className="text-sekunder">Memuat daftar pesanan…</p>
          {[0, 1, 2].map((baris) => <div aria-hidden="true" key={baris} className="h-24 rounded-kartu bg-brand-50 motion-safe:animate-pulse" />)}
        </div>
      }>
        <HasilPesanan filter={filter} kueri={kueri} />
      </Suspense>
    </>
  );
}
