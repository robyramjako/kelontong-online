import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AksiPesanan } from "@/components/admin/aksi-pesanan";
import { LencanaPesanan } from "@/components/admin/lencana-pesanan";
import { Kartu, LencanaStatus } from "@/components/ui/dasar";
import { filterPesananAdmin, jamWib, kueriPesananAdmin, labelPembayaran, labelStatusBayar, tanggalWib } from "@/lib/admin-pesanan";
import { formatJumlah, rupiah } from "@/lib/produk";
import { riwayatBuktiTransfer } from "@/server/data-pesanan";
import { cariPesananAdmin } from "@/server/penyimpanan-pesanan";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Detail pesanan admin" };

const labelBukti = {
  menunggu_verifikasi: "Menunggu verifikasi", diterima: "Diterima", ditolak: "Ditolak", dibatalkan: "Dibatalkan",
};

export default async function DetailAdminPage({ params, searchParams }: PageProps<"/admin/pesanan/[id]">) {
  await wajibSesiAdmin();
  const { id } = await params;
  const kueri = kueriPesananAdmin(filterPesananAdmin(await searchParams));
  const p = await cariPesananAdmin(id);
  if (!p) notFound();

  const antar = p.type === "antar";
  const riwayat = p.paymentMethod === "transfer_manual" ? await riwayatBuktiTransfer(p.id) : [];
  const buktiMenunggu = p.status === "menunggu_pembayaran" && p.paymentStatus === "menunggu_verifikasi"
    ? riwayat.find((bukti) => bukti.status === "menunggu_verifikasi")?.id : undefined;
  const buktiUrl = `/api/admin/pesanan/${encodeURIComponent(p.id)}/bukti`;


  return (
    <>
      <Link href={`/admin${kueri}`} className="mb-2 inline-flex min-h-11 items-center gap-2 font-semibold text-brand-700 underline-offset-4 hover:underline">
        <ArrowLeft aria-hidden="true" className="size-4" /> Kembali ke daftar pesanan
      </Link>
      <h1 className="font-bold text-brand-900">Pesanan {p.orderCode}</h1>
      <p className="mt-1 text-sm text-sekunder"><time dateTime={p.createdAt}>{tanggalWib(p.createdAt)} · {jamWib(p.createdAt)}</time></p>
      <div className="my-4 flex flex-wrap gap-2">
        <LencanaPesanan status={p.status} />
        {p.placedOutsideHours && <LencanaStatus jenis="peringatan">Masuk di luar jam buka</LencanaStatus>}
      </div>
      {p.cancelReason && <p className="mb-4 rounded-kartu bg-latar-galat p-3 break-words text-galat"><strong>Alasan pembatalan</strong><br />{p.cancelReason}</p>}
      <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Kartu>
            <h2 className="mb-3 font-bold text-brand-900">Rincian barang</h2>
            <ul className="divide-y divide-garis">
              {p.items.map((item) => (
                <li key={item.productId ?? item.bundleId ?? item.name} className="flex justify-between gap-2 py-2">
                  <div className="min-w-0 break-words">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-sekunder">{formatJumlah(Number(item.qty))} {item.unit} × {rupiah(item.unitPrice)}</p>
                  </div>
                  <p className="shrink-0 font-semibold">{rupiah(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 grid gap-1 border-t border-garis pt-3 text-sm">
              <div className="flex justify-between gap-2"><dt>Subtotal</dt><dd>{rupiah(p.subtotal)}</dd></div>
              {p.discount > 0 && <div className="flex justify-between gap-2"><dt>Potongan voucher{p.voucherCode ? ` (${p.voucherCode})` : ""}</dt><dd>− {rupiah(p.discount)}</dd></div>}
              <div className="flex justify-between gap-2"><dt>Ongkir</dt><dd>{rupiah(p.shippingFee)}</dd></div>
              <div className="flex justify-between gap-2 text-lg font-bold text-brand-900"><dt>Total</dt><dd>{rupiah(p.total)}</dd></div>
            </dl>
          </Kartu>
          <Kartu>
            <h2 className="mb-3 font-bold text-brand-900">Pembayaran</h2>
            <p className="font-semibold">{labelPembayaran[p.paymentMethod]}</p>
            <p className="text-sm text-sekunder">{labelStatusBayar[p.paymentStatus]}</p>
            {riwayat.length > 0 ? (
              <div className="mt-3 border-t border-garis pt-3">
                <h3 className="mb-2 font-semibold">Riwayat bukti transfer</h3>
                <ul className="divide-y divide-garis">
                  {riwayat.map((bukti, indeks) => (
                    <li key={bukti.id} className="py-2">
                      <p className="font-semibold">Bukti {riwayat.length - indeks} · {labelBukti[bukti.status]}</p>
                      <p className="text-sm text-sekunder">
                        Diunggah <time dateTime={bukti.uploadedAt.toISOString()}>{tanggalWib(bukti.uploadedAt.toISOString())} · {jamWib(bukti.uploadedAt.toISOString())}</time>
                      </p>
                      {bukti.reviewedAt && <p className="text-sm text-sekunder">
                        Keputusan <time dateTime={bukti.reviewedAt.toISOString()}>{tanggalWib(bukti.reviewedAt.toISOString())} · {jamWib(bukti.reviewedAt.toISOString())}</time>
                      </p>}
                      <a href={`${buktiUrl}?bukti=${encodeURIComponent(bukti.id)}`} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">
                        Unduh bukti {riwayat.length - indeks}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : p.paymentMethod === "transfer_manual" && p.status === "menunggu_pembayaran" && (
              <p className="mt-2 text-sm text-sekunder">Belum ada bukti transfer.</p>
            )}
          </Kartu>
        </div>
        <div className="grid min-w-0 gap-4">
          <Kartu>
            <h2 className="mb-3 font-bold text-brand-900">Data pembeli</h2>
            <dl className="grid gap-2 text-sm">
              <div><dt className="text-sekunder">Nama penerima</dt><dd className="font-semibold break-words">{p.customerName}</dd></div>
              <div><dt className="text-sekunder">Nomor HP</dt><dd className="font-semibold">{p.customerPhone}</dd></div>
              <div><dt className="text-sekunder">Cara menerima</dt><dd className="font-semibold">{antar ? "Antar ke rumah" : "Ambil di toko"}</dd></div>
              {antar && <div><dt className="text-sekunder">Alamat pengantaran</dt>
                <dd className="font-semibold break-words">{[p.address, p.areaName, p.zoneName].filter(Boolean).join(" · ")}</dd>
              </div>}
              {p.completedAt && <div><dt className="text-sekunder">Pesanan selesai</dt>
                <dd className="font-semibold"><time dateTime={p.completedAt}>{tanggalWib(p.completedAt)} · {jamWib(p.completedAt)}</time></dd>
              </div>}
              {p.estimatedAt && <div><dt className="text-sekunder">{antar ? "Estimasi tiba" : "Estimasi siap diambil"}</dt>
                <dd className="font-semibold"><time dateTime={p.estimatedAt}>{tanggalWib(p.estimatedAt)} · {jamWib(p.estimatedAt)}</time></dd>
              </div>}
            </dl>
          </Kartu>
          <AksiPesanan id={p.id} status={p.status} cara={p.type} estimasi={p.estimatedAt} versi={p.updatedAt} buktiMenunggu={buktiMenunggu} />
        </div>
      </div>
    </>
  );
}
