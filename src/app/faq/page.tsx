import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import { rupiah } from "@/lib/produk";
import { connection } from "next/server";
import type { KonfigurasiCheckout } from "@/lib/checkout";
import { bacaPengantaran } from "@/server/pengaturan-toko";
import "../katalog.css";

const title = "FAQ dan Panduan Belanja | Kelontong Online";
const description = "Panduan cara pesan, ongkir, pengambilan di toko, pembayaran, dan pelacakan pesanan Kelontong Online.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description },
};

const gayaLink = "rounded-sm font-semibold text-brand-700 underline underline-offset-2";

function daftarTopik(pengantaran: KonfigurasiCheckout) {
  const jamBuka = pengantaran.jamBuka.replace(":", ".");
  const jamTutup = pengantaran.jamTutup.replace(":", ".");
  return [
    {
      id: "belanja",
      judul: "Cara belanja",
      pertanyaan: [
        {
          tanya: "Bagaimana cara memesan?",
          jawab: <p>Buka <Link href="/" className={gayaLink}>katalog</Link>, cari barang, lalu pilih <strong>Tambah</strong>. Periksa atau ubah jumlahnya di <Link href="/keranjang" className={gayaLink}>Keranjang</Link>. Pilih <strong>Lanjut ke Checkout</strong>, isi data pesanan, lalu tekan <strong>Buat Pesanan</strong>. Anda bisa belanja tanpa membuat akun.</p>,
        },
        {
          tanya: "Bisakah saya membeli 0,5 kg gula?",
          jawab: <p>Bisa. Gula dijual per kelipatan 0,5 kg dan minyak curah per 0,5 liter. Tombol <strong>Tambah</strong> memasukkan satu kelipatan. Di Keranjang, gunakan tombol tambah dan kurang atau ketik jumlah yang sesuai dengan kelipatan serta stok barang.</p>,
        },
      ],
    },
    {
      id: "pengantaran",
      judul: "Antar, ambil, dan jam buka",
      pertanyaan: [
        {
          tanya: "Berapa minimum belanja untuk diantar?",
          jawab: pengantaran.minimumAntar > 0
            ? <p>Subtotal barang minimal <strong>{rupiah(pengantaran.minimumAntar)}</strong> sebelum potongan voucher dan ongkir. Jika belanja Anda masih di bawah batas, tambahkan barang atau pilih <strong>Ambil di toko</strong>.</p>
            : <p>Pengantaran tersedia tanpa minimum belanja.</p>,
        },
        {
          tanya: "Bagaimana cara ambil pesanan di toko?",
          jawab: <p>Pilih <strong>Ambil di toko</strong> saat checkout. Anda bisa mengambil pesanan selama toko buka setelah statusnya <strong>Siap diambil</strong>. Ambil di toko bebas ongkir dan tanpa minimum belanja.</p>,
        },
        {
          tanya: "Bagaimana cara menghitung ongkir?",
          jawab: (
            <>
              <p>Pilih wilayah pengantaran saat checkout. Ongkir mengikuti zona dan sudah termasuk biaya layanan.</p>
              <ul className="list-disc space-y-1 pl-5">
                {pengantaran.zona.map((zona) => (
                  <li key={zona.id}><strong>{zona.nama}</strong> ({zona.wilayah.join(", ")}) {rupiah(zona.ongkir)}.</li>
                ))}
              </ul>
              <p>Jika wilayah Anda belum terdaftar, pilih <strong>Ambil di toko</strong>.</p>
            </>
          ),
        },
        {
          tanya: "Kapan saya mendapat gratis ongkir?",
          jawab: <p>Gratis ongkir berlaku untuk pesanan antar dengan subtotal barang <strong>di atas {rupiah(pengantaran.ambangGratisOngkir)}</strong>, setelah promo barang dan sebelum voucher. Jika subtotal tepat {rupiah(pengantaran.ambangGratisOngkir)}, ongkir tetap mengikuti zona.</p>,
        },
        {
          tanya: "Bisakah saya memesan saat toko tutup?",
          jawab: <p>Toko buka setiap hari pukul <strong>{jamBuka}-{jamTutup} WIB</strong>. Anda tetap bisa memesan saat toko tutup. Pesanan sebelum jam buka diproses hari itu mulai pukul {jamBuka} WIB. Pesanan setelah jam tutup diproses besok mulai pukul {jamBuka} WIB.</p>,
        },
      ],
    },
    {
      id: "pesanan-faq",
      judul: "Pembayaran dan pesanan",
      pertanyaan: [
        {
          tanya: "Apa saja cara bayar yang tersedia?",
          jawab: (
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>COD.</strong> Bayar saat pesanan diantar atau Anda ambil di toko.</li>
              <li><strong>Transfer manual (simulasi).</strong> Buka halaman status untuk melihat rekening contoh dan nominal. Unggah foto bukti JPG atau PNG, maksimal 2 MB, lalu tunggu verifikasi.</li>
              <li><strong>Pembayaran online (simulasi).</strong> Pilih <strong>Bayar Sekarang</strong> di halaman status untuk menjalankan simulasi pembayaran.</li>
            </ul>
          ),
        },
        {
          tanya: "Kapan saya bisa membatalkan pesanan?",
          jawab: <p>Anda bisa memilih <strong>Batalkan Pesanan</strong> di halaman status saat pesanan masih <strong>Menunggu pembayaran</strong> atau <strong>Pesanan diterima</strong>. Periksa kode pesanan sebelum mengonfirmasi. Jika pesanan sudah diproses, hubungi toko bila perlu mengubahnya.</p>,
        },
        {
          tanya: "Bagaimana cara melacak pesanan?",
          jawab: <p>Buka tautan status setelah membuat pesanan, atau pilih pesanan di <Link href="/pesanan" className={gayaLink}>Pesanan Saya</Link> pada perangkat yang Anda pakai untuk belanja. Halaman status menampilkan kode pesanan, tahap perjalanan, dan estimasi tiba atau siap diambil jika sudah tersedia.</p>,
        },
      ],
    },
  ];
}

export default async function HalamanFaq() {
  await connection();
  const topik = daftarTopik(await bacaPengantaran());
  return (
    <BingkaiToko halaman="faq">
      <div className="mx-auto max-w-3xl">
        <h1 className="mt-2 mb-2 font-bold text-brand-900 sm:mt-5">FAQ dan Panduan Belanja</h1>
        <p className="mb-6 text-sekunder sm:mb-8">Pilih pertanyaan untuk melihat jawabannya.</p>
        <div className="grid gap-6 sm:gap-8">
          {topik.map(({ id, judul, pertanyaan }) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id} className="mb-2 font-bold text-brand-900">{judul}</h2>
              <div className="grid gap-2">
                {pertanyaan.map(({ tanya, jawab }) => (
                  <details key={tanya} className="group rounded-kartu border border-garis bg-permukaan shadow-kartu open:border-brand-200">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-kartu px-3 py-2 leading-snug font-semibold text-brand-900 hover:bg-brand-50 sm:px-4 [&::-webkit-details-marker]:hidden">
                      {tanya}
                      <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-brand-700 group-open:rotate-180" />
                    </summary>
                    <div className="grid gap-2 border-t border-garis px-3 py-3 text-sm text-sekunder sm:px-4 sm:text-base">
                      {jawab}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </BingkaiToko>
  );
}
