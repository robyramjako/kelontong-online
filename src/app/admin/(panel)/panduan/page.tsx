import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Panduan admin" };

const topik = [
  {
    judul: "Pesanan dan pembayaran",
    pertanyaan: [
      {
        tanya: "Bagaimana memproses pesanan dan mengisi estimasi?",
        jawab: "Buka pesanan dari bagian Perlu ditangani. Untuk pesanan yang sudah diterima, pilih Tandai Diproses dan isi tanggal serta jam estimasi dalam WIB. Lanjutkan dengan Tandai Diantar atau Tandai Siap Diambil sesuai cara menerima. Pilih Tandai Selesai setelah pesanan diterima pembeli. COD ditandai lunas saat selesai.",
        href: "/admin", tautan: "Buka daftar pesanan",
      },
      {
        tanya: "Bagaimana memeriksa bukti transfer?",
        jawab: "Buka detail pesanan yang menunggu verifikasi, lalu pilih Lihat bukti transfer dan cocokkan nominalnya dengan total pesanan. Pilih Terima untuk menandai pembayaran lunas dan membuka tahap pemrosesan. Pilih Tolak agar pembeli bisa mengunggah ulang bukti.",
        href: "/admin", tautan: "Buka daftar pesanan",
      },
      {
        tanya: "Kapan pesanan bisa dibatalkan?",
        jawab: "Sebelum pesanan selesai, buka detail dan pilih Batalkan pesanan. Isi alasan minimal lima karakter. Alasan muncul di halaman status pembeli, sementara stok dan kuota voucher yang terpakai dikembalikan.",
      },
    ],
  },
  {
    judul: "Etalase dan promo",
    pertanyaan: [
      {
        tanya: "Bagaimana mengelola produk, stok, dan promo?",
        jawab: "Pilih Tambah produk atau Ubah. Isi harga per satuan, stok tersedia, dan kelipatan jual, misalnya 0,5 kg. Untuk promo, isi harga yang lebih rendah dari harga normal beserta waktu mulai dan akhir. Hapus centang Aktif untuk menyembunyikan produk dari katalog.",
        href: "/admin/produk", tautan: "Buka Produk",
      },
      {
        tanya: "Bagaimana menyusun paket sembako?",
        jawab: "Tentukan nama dan harga paket, lalu pilih produk isi beserta jumlah sesuai kelipatan jualnya. Stok paket mengikuti stok isi yang paling membatasi. Paket disembunyikan dari katalog jika salah satu produk isinya nonaktif.",
        href: "/admin/paket", tautan: "Buka Paket",
      },
      {
        tanya: "Bagaimana membuat voucher?",
        jawab: "Isi kode yang belum digunakan, jenis potongan persen atau nominal, minimum belanja, periode, dan kuota. Pembeli memasukkan kode di checkout. Kuota dipakai saat pesanan dibuat dan kembali jika pesanan dibatalkan. Hapus centang Aktif untuk menghentikan pemakaian.",
        href: "/admin/voucher", tautan: "Buka Voucher",
      },
    ],
  },
  {
    judul: "Laporan dan pengaturan",
    pertanyaan: [
      {
        tanya: "Bagaimana membaca laporan penjualan?",
        jawab: "Pilih tanggal dari dan sampai, lalu tekan Tampilkan. Laporan menghitung pesanan berdasarkan tanggal selesai dalam WIB. Total penjualan sudah memasukkan ongkir dan potongan voucher. Nilai di tabel produk dan paket berasal dari rincian barang sebelum ongkir dan potongan.",
        href: "/admin/laporan", tautan: "Buka Laporan",
      },
      {
        tanya: "Bagaimana mengubah jam, ongkir, dan rekening?",
        jawab: "Ubah jam operasional, ambang gratis ongkir, tiga zona, atau rekening transfer manual. Masukkan setiap wilayah pada satu baris dan daftarkan ke satu zona saja. Simpan pengaturan agar checkout memakai aturan baru untuk pesanan berikutnya.",
        href: "/admin/pengaturan", tautan: "Buka Pengaturan",
      },
    ],
  },
];

export default async function PanduanPage() {
  await wajibSesiAdmin();
  return (
    <>
      <h1 className="mb-4 font-bold text-brand-900">Panduan admin</h1>
      <p className="mb-5 text-sekunder">Pilih pertanyaan untuk melihat langkah kerja di panel admin.</p>
      <div className="grid min-w-0 items-start grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-(--jarak-bagian)">
        {topik.map(({ judul, pertanyaan }) => (
          <section key={judul}>
            <h2 className="mb-2 font-bold text-brand-900">{judul}</h2>
            <div className="grid gap-2">
              {pertanyaan.map(({ tanya, jawab, href, tautan }) => (
                <details key={tanya} className="group rounded-kartu border border-garis bg-permukaan shadow-kartu open:border-brand-300">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-kartu px-4 py-2 font-semibold text-brand-900 hover:bg-brand-50 [&::-webkit-details-marker]:hidden">
                    {tanya}<ChevronDown aria-hidden="true" className="size-5 shrink-0 group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-garis px-4 pt-3 pb-4 text-sm text-sekunder">
                    <p>{jawab}</p>
                    {href && <Link href={href} className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">{tautan}</Link>}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
