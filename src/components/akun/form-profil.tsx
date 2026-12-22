"use client";

import { useActionState, useEffect, useState } from "react";
import { ubahNamaPembeli } from "@/app/(akun-pembeli)/aksi";
import { segarkanAkunPembeli } from "@/lib/use-akun-pembeli";
import { Input, Kartu, Tombol } from "@/components/ui/dasar";

export function FormProfil({ awal, email, telepon }: { awal: string; email: string; telepon: string }) {
  const [nama, setNama] = useState(awal);
  const [hasil, aksi, pending] = useActionState(ubahNamaPembeli, {});
  useEffect(() => { if (hasil.ok) void segarkanAkunPembeli(); }, [hasil]);
  return (
    <Kartu>
      <h2 className="mb-4 font-bold text-brand-900">Akun Saya</h2>
      <form action={aksi} className="grid gap-4">
        <Input id="profil-nama" label="Nama" name="nama" value={nama}
          onChange={(event) => setNama(event.target.value)} minLength={2} maxLength={60} galat={hasil.galat?.nama} required />
        <div className="grid-form">
          <Input id="profil-email" label="Email" value={email} disabled readOnly />
          <Input id="profil-telepon" label="Nomor HP" value={telepon} disabled readOnly />
        </div>
        <Tombol type="submit" className="sm:justify-self-start" disabled={nama.trim() === awal || nama.trim().length < 2} memuat={pending}>Simpan nama</Tombol>
        {hasil.pesan && <p role="status" className="text-sm font-semibold text-brand-700">{hasil.pesan}</p>}
      </form>
    </Kartu>
  );
}
