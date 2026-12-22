import type { Metadata } from "next";
import { KeyRound, MapPin, ReceiptText, UserRound } from "lucide-react";
import Link from "next/link";
import { DialogSandi } from "@/components/akun/dialog-sandi";
import { FormAlamat } from "@/components/akun/form-alamat";
import { FormProfil } from "@/components/akun/form-profil";
import { BeliLagi } from "@/components/pesanan/beli-lagi";
import { LencanaPesanan } from "@/components/pesanan/daftar-pesanan";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import { KonfirmasiKeluarPembeli } from "@/components/toko/menu-akun";
import { Kartu } from "@/components/ui/dasar";
import { tanggalWib } from "@/lib/admin-pesanan";
import { rupiah } from "@/lib/produk";
import { wajibPembeli } from "@/server/akun-pembeli";
import { bacaPengantaran } from "@/server/pengaturan-toko";
import { riwayatAkun } from "@/server/penyimpanan-pesanan";

export const metadata: Metadata = { title: "Akun pembeli" };

const menu = [
  { id: "profil", judul: "Akun Saya", rincian: "Data diri pembeli", Ikon: UserRound },
  { id: "pesanan", judul: "Pesanan Saya", rincian: "Riwayat dan status belanja", Ikon: ReceiptText },
  { id: "alamat", judul: "Alamat Tersimpan", rincian: "Tujuan pengantaran", Ikon: MapPin },
  { id: "sandi", judul: "Ubah Kata Sandi", rincian: "Pengaturan keamanan akun", Ikon: KeyRound },
] as const;

function samarkanEmail(email: string) {
  const [nama, domain] = email.split("@");
  return `${nama[0]}•••@${domain[0]}•••`;
}

export default async function HalamanAkun({ searchParams }: PageProps<"/akun">) {
  const [{ firebaseUid, profil }, query] = await Promise.all([wajibPembeli(), searchParams]);
  const bagian = menu.find((item) => item.id === query.bagian)?.id ?? "profil";
  const pesanan = bagian === "pesanan" ? await riwayatAkun(firebaseUid) : [];
  const pengantaran = bagian === "alamat" ? await bacaPengantaran() : null;
  return (
    <BingkaiToko halaman="akun">
      <h1 className="mb-4 font-bold text-brand-900">Akun pembeli</h1>
      <div className="grid min-w-0 items-start gap-(--jarak-bagian) md:grid-cols-[minmax(14rem,1fr)_minmax(0,3fr)]">
        <aside className="min-w-0 rounded-kartu border border-garis bg-permukaan">
          <div className="flex items-center gap-3 border-b border-garis p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800"><UserRound aria-hidden="true" className="size-5" /></span>
            <p className="min-w-0 font-bold text-brand-900">{profil.nama}</p>
          </div>
          <nav aria-label="Menu akun" className="p-2">
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-1">
              {menu.map(({ id, judul, rincian, Ikon }) => (
                <li className="min-w-0" key={id}>
                  <Link href={id === "profil" ? "/akun" : `/akun?bagian=${id}`} aria-current={bagian === id ? "page" : undefined}
                    className="flex h-full min-h-14 items-center gap-1.5 rounded-kontrol text-sm md:text-base border border-garis px-2 py-2 hover:bg-brand-50 aria-[current=page]:border-brand-700 aria-[current=page]:ring-1 aria-[current=page]:ring-brand-700 aria-[current=page]:bg-brand-100">
                    <Ikon aria-hidden="true" className="size-5 shrink-0 text-brand-700" />
                    <span><strong className="block leading-tight text-brand-900">{judul}</strong><span className="hidden text-xs text-sekunder sm:block">{rincian}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-garis p-2 md:hidden"><KonfirmasiKeluarPembeli /></div>
        </aside>
        <div className="min-w-0">
          {bagian === "profil" && <FormProfil awal={profil.nama} email={samarkanEmail(profil.email)} telepon={`••••••${profil.telepon.slice(-4)}`} />}
          {bagian === "alamat" && pengantaran && <FormAlamat awal={profil.alamatTersimpan} zona={pengantaran.zona} />}
          {bagian === "sandi" && (
            <Kartu className="grid justify-items-start gap-3">
              <h2 className="font-bold text-brand-900">Ubah Kata Sandi</h2>
              <DialogSandi />
              <Link href="/lupa-kata-sandi" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">Kirim tautan reset lewat email</Link>
            </Kartu>
          )}
          {bagian === "pesanan" && (
            <section id="riwayat" aria-labelledby="judul-riwayat">
              <h2 id="judul-riwayat" className="mb-3 font-bold text-brand-900">Pesanan Saya</h2>
              {pesanan.length ? (
                <ul className="grid gap-3">
                  {pesanan.map((p) => (
                    <li key={p.token}>
                      <Kartu className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-brand-900">{p.kode}</h3>
                          <p className="text-sm text-sekunder"><time dateTime={p.createdAt}>{tanggalWib(p.createdAt)}</time> · {rupiah(p.total)}</p>
                          <LencanaPesanan status={p.status} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/pesanan/${p.token}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-brand-700 underline">Lihat status</Link>
                          <BeliLagi token={p.token} />
                        </div>
                      </Kartu>
                    </li>
                  ))}
                </ul>
              ) : <Kartu><ReceiptText aria-hidden="true" className="mb-3 size-8 text-brand-700" /><p className="font-semibold text-brand-900">Belum ada pesanan di akun ini.</p><Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">Lihat katalog</Link></Kartu>}
            </section>
          )}
        </div>
      </div>
    </BingkaiToko>
  );
}
