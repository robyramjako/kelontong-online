"use client";

import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { gantiSandiPembeli } from "@/app/(akun-pembeli)/aksi";
import { Dialog } from "@/components/ui/dialog";
import { Input, Tombol } from "@/components/ui/dasar";

function FormSandi() {
  const [hasil, aksi, pending] = useActionState(gantiSandiPembeli, {});
  const [lihat, aturLihat] = useState(false);
  const [lama, isiLama] = useState("");
  const [baru, isiBaru] = useState("");
  const [konfirmasi, isiKonfirmasi] = useState("");
  const jenis = lihat ? "text" : "password";
  const aturan = [
    { label: "Minimal 15 karakter", lulus: baru.length >= 15 },
    { label: "Maksimal 72 byte", lulus: !!baru && new TextEncoder().encode(baru).length <= 72 },
    { label: "Berbeda dari kata sandi lama", lulus: !!lama && !!baru && lama !== baru },
    { label: "Kedua isian kata sandi baru sama", lulus: !!baru && baru === konfirmasi },
  ];
  return (
    <form action={aksi} className="grid gap-3">
      <Input id="sandi-lama-akun" name="lama" label="Kata sandi lama" type={jenis} autoComplete="current-password"
        value={lama} onChange={(e) => isiLama(e.target.value)} aria-describedby={hasil.pesan ? "galat-ganti-sandi" : undefined}
        aria-invalid={!!hasil.pesan} required />
      {hasil.pesan && <p id="galat-ganti-sandi" role="alert" className="text-sm font-semibold text-galat">{hasil.pesan}</p>}
      <Input id="sandi-baru-akun" name="sandi" label="Kata sandi baru" type={jenis} autoComplete="new-password"
        value={baru} onChange={(e) => isiBaru(e.target.value)} galat={hasil.sandi} aria-describedby="aturan-sandi-akun" required />
      <Input id="konfirmasi-sandi-akun" name="konfirmasi" label="Ulangi kata sandi baru" type={jenis} autoComplete="new-password"
        value={konfirmasi} onChange={(e) => isiKonfirmasi(e.target.value)} galat={hasil.konfirmasi} required />
      <Tombol varian="sekunder" className="justify-self-start" onClick={() => aturLihat(!lihat)}>
        {lihat ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        {lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
      </Tombol>
      <ul id="aturan-sandi-akun" className="grid gap-1 text-sm text-sekunder">
        {aturan.map(({ label, lulus }) => {
          const Ikon = lulus ? Check : Circle;
          return <li key={label} className="flex items-start gap-2"><Ikon aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand-700" />
            <span className="sr-only">{lulus ? "Terpenuhi. " : "Belum terpenuhi. "}</span>{label}</li>;
        })}
      </ul>
      <Tombol type="submit" memuat={pending} disabled={!aturan.every((item) => item.lulus)}>Simpan kata sandi</Tombol>
    </form>
  );
}

export function DialogSandi() {
  return (
    <Dialog judul="Ubah kata sandi" deskripsi="Setelah kata sandi diubah, masuk kembali dengan kata sandi baru."
      pemicu={<Tombol>Ubah kata sandi</Tombol>}>
      <FormSandi />
    </Dialog>
  );
}
