"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { daftarPembeli, masukPembeli } from "@/app/(akun-pembeli)/aksi";
import { Input, Kartu, Tombol } from "@/components/ui/dasar";

export function FormMasuk({ daftar = false, sesudahDaftar = false, sesudahReset = false }: { daftar?: boolean; sesudahDaftar?: boolean; sesudahReset?: boolean }) {
  const [hasil, aksi, menunggu] = useActionState(daftar ? daftarPembeli : masukPembeli, {});
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [email, setEmail] = useState("");
  const galat = hasil.galat ?? {};
  const galatUmum = hasil.pesan ? "galat-akun" : undefined;

  return (
    <Kartu className="mx-auto grid max-w-lg gap-4 p-4 sm:p-6">
      <div>
        <h1 className="font-bold text-brand-900">{daftar ? "Daftar akun pembeli" : "Masuk sebagai pembeli"}</h1>
        <p className="mt-2 text-sm text-sekunder">{daftar ? "Simpan alamat dan lihat riwayat pesanan di satu tempat." : "Lihat riwayat pesanan dan gunakan alamat tersimpan."}</p>
      </div>
      {sesudahDaftar && <p role="status" className="rounded-kontrol bg-brand-50 p-3 text-sm text-brand-900">Jika pendaftaran berhasil, masuk dengan email dan kata sandi Anda.</p>}
      {sesudahReset && <p role="status" className="rounded-kontrol bg-brand-50 p-3 text-sm text-brand-900">Kata sandi berhasil diubah. Masuk dengan kata sandi baru.</p>}
      <form action={aksi} className="grid gap-3">
        {daftar && (
          <>
            <Input id="akun-nama" name="nama" label="Nama" autoComplete="name" value={nama} onChange={(e) => setNama(e.target.value)} maxLength={60} galat={galat.nama} required />
            <Input id="akun-telepon" name="telepon" label="Nomor HP" type="tel" autoComplete="tel" value={telepon} onChange={(e) => setTelepon(e.target.value)} maxLength={14} galat={galat.telepon} required />
          </>
        )}
        <Input id="akun-email" name="email" label="Email" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} maxLength={254} galat={galat.email} aria-describedby={!daftar ? galatUmum : undefined} aria-invalid={!daftar && !!galatUmum} required />
        <Input id="akun-sandi" name="sandi" label="Kata sandi" type="password" autoComplete={daftar ? "new-password" : "current-password"}
          minLength={daftar ? 15 : undefined} maxLength={daftar ? 72 : undefined} galat={galat.sandi} aria-describedby={daftar ? "petunjuk-sandi" : galatUmum} aria-invalid={!daftar && !!galatUmum} required />
        {!daftar && <Link href="/lupa-kata-sandi" className="inline-flex min-h-11 w-fit items-center text-sm font-semibold text-brand-700 underline underline-offset-4">Lupa kata sandi?</Link>}
        {daftar && <p id="petunjuk-sandi" className="text-sm text-sekunder">Gunakan minimal 15 karakter. Batasnya 72 byte. Emoji dapat memakai lebih dari satu byte.</p>}
        {hasil.pesan && <p id="galat-akun" role="alert" className="text-sm font-semibold text-galat">{hasil.pesan}</p>}
        <Tombol type="submit" memuat={menunggu}>{menunggu ? "Memproses…" : daftar ? "Daftar" : "Masuk"}</Tombol>
      </form>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-garis pt-2 text-sm">
        <Link href={daftar ? "/masuk" : "/daftar"} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">
          {daftar ? "Sudah punya akun? Masuk" : "Buat akun pembeli"}
        </Link>
        <Link href="/checkout" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4">Checkout tanpa akun</Link>
      </div>
    </Kartu>
  );
}
