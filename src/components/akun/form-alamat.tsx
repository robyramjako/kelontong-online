"use client";

import { useActionState, useId, useState } from "react";
import { ubahAlamat } from "@/app/(akun-pembeli)/aksi";
import { Kartu, Tombol } from "@/components/ui/dasar";
import type { AlamatPembeli } from "@/lib/akun-pembeli";
import type { KonfigurasiCheckout } from "@/lib/checkout";

export function FormAlamat({ awal, zona }: { awal: AlamatPembeli | null; zona: KonfigurasiCheckout["zona"] }) {
  const id = useId();
  const [hasil, aksi, memuat] = useActionState(ubahAlamat, {});
  const [wilayah, aturWilayah] = useState(awal?.wilayah ?? "");
  const [alamat, aturAlamat] = useState(awal?.alamat ?? "");
  const galat = hasil.galat ?? {};
  const gaya = "min-h-11 w-full min-w-0 rounded-kontrol border border-sekunder bg-permukaan px-3 py-2 aria-invalid:border-galat";
  return (
    <Kartu>
      <h2 className="mb-2 font-bold text-brand-900">Alamat tersimpan</h2>
      <form action={aksi} className="grid gap-3">
        <fieldset disabled={memuat} className="grid min-w-0 gap-3">
          <div className="grid gap-1">
            <label htmlFor={id + "-wilayah"} className="font-semibold">Wilayah</label>
            <select id={id + "-wilayah"} name="wilayah" value={wilayah} onChange={(e) => aturWilayah(e.target.value)}
              aria-invalid={!!galat.wilayah} aria-describedby={galat.wilayah ? id + "-galat-wilayah" : undefined} className={gaya}>
              <option value="">Pilih wilayah</option>
              {zona.map((z) => <optgroup key={z.id} label={z.nama}>{z.wilayah.map((w) => <option key={w}>{w}</option>)}</optgroup>)}
            </select>
            {galat.wilayah && <p id={id + "-galat-wilayah"} role="alert" className="text-sm text-galat">{galat.wilayah}</p>}
          </div>
          <div className="grid gap-1">
            <label htmlFor={id + "-alamat"} className="font-semibold">Alamat lengkap</label>
            <textarea id={id + "-alamat"} name="alamat" value={alamat} onChange={(e) => aturAlamat(e.target.value)} rows={3} maxLength={200}
              aria-invalid={!!galat.alamat} aria-describedby={galat.alamat ? id + "-galat-alamat" : undefined} className={gaya} />
            {galat.alamat && <p id={id + "-galat-alamat"} role="alert" className="text-sm text-galat">{galat.alamat}</p>}
          </div>
        </fieldset>
        <Tombol type="submit" className="sm:justify-self-start" memuat={memuat}>{memuat ? "Menyimpan…" : "Simpan alamat"}</Tombol>
        {hasil.pesan && <p role="status" className="text-sm font-semibold text-brand-700">{hasil.pesan}</p>}
      </form>
    </Kartu>
  );
}
