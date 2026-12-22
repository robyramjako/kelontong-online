"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { kirimPermintaanReset } from "@/app/(akun-pembeli)/aksi";
import { Input, Kartu, Tombol } from "@/components/ui/dasar";
import { pesanPermintaanReset } from "@/lib/reset-pembeli";

export function FormPermintaanReset() {
  const [hasil, aksi, menunggu] = useActionState(kirimPermintaanReset, {});
  const [email, setEmail] = useState("");
  return (
    <Kartu className="mx-auto grid max-w-lg gap-4 p-4 sm:p-6">
      <h1 className="font-bold text-brand-900">Lupa kata sandi?</h1>
      <p className="text-sm text-sekunder">Masukkan email yang Anda gunakan saat mendaftar. Jika email terdaftar, Anda akan menerima tautan untuk membuat kata sandi baru.</p>
      <form action={aksi} className="grid gap-3">
        <Input id="reset-email" name="email" label="Email akun" type="email" autoComplete="email"
          maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} galat={hasil.emailGalat} required />
        <Tombol type="submit" memuat={menunggu}>{menunggu ? "Mengirim…" : "Kirim tautan lewat email"}</Tombol>
      </form>
      {hasil.selesai && <p role="status" className="rounded-kontrol bg-brand-50 p-3 text-sm text-brand-900">{pesanPermintaanReset}</p>}
      <Link href="/masuk" className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-700 underline underline-offset-4">Kembali ke Masuk</Link>
    </Kartu>
  );
}
