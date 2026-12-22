"use client";

import { Banknote, Clock3, Store, Truck } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { simpanPengaturanToko } from "@/app/admin/(panel)/aksi-pengaturan";
import { Input, Kartu, LencanaStatus, Tombol } from "@/components/ui/dasar";
import { kanalPengaturanToko, type HasilPengaturan, type PengaturanToko } from "@/lib/pengaturan-toko";

export function FormPengaturan({ awal }: { awal: PengaturanToko }) {
  const [versi, ubahVersi] = useState(awal.versi);
  const [hasil, aturHasil] = useState<HasilPengaturan | null>(null);
  const [menyimpan, aturMenyimpan] = useState(false);
  const ringkasan = useRef<HTMLParagraphElement>(null);
  const galat = hasil?.galat ?? {};
  const gagal = hasil !== null && hasil.versi === undefined;

  useEffect(() => {
    if (gagal) ringkasan.current?.focus();
  }, [gagal, hasil]);

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (menyimpan) return;
    const form = new FormData(event.currentTarget);
    aturMenyimpan(true);
    aturHasil(null);
    try {
      const data = await simpanPengaturanToko(form);
      aturHasil(data);
      if (data.versi !== undefined) {
        ubahVersi(data.versi);
        if (typeof BroadcastChannel !== "undefined") {
          const kanal = new BroadcastChannel(kanalPengaturanToko);
          kanal.postMessage("diperbarui");
          kanal.close();
        }
      }
    } catch {
      aturHasil({ pesan: "Pengaturan belum bisa disimpan. Coba lagi." });
    } finally {
      aturMenyimpan(false);
    }
  }

  return (
    <form className="grid min-w-0 gap-4" onSubmit={kirim}>
      <input type="hidden" name="versi" value={versi} />
      {gagal && <p ref={ringkasan} role="alert" tabIndex={-1} className="rounded-kontrol bg-latar-galat p-3 font-semibold text-galat">{hasil.pesan}</p>}
      <fieldset className="grid min-w-0 gap-4 2xl:grid-cols-2" disabled={menyimpan} aria-label="Pengaturan toko">
        <Kartu className="grid min-w-0 gap-3">
          <h2 className="flex items-center gap-2 font-bold text-brand-900">
            <Store className="size-5 shrink-0" aria-hidden="true" />Identitas toko
          </h2>
          <div className="grid-form">
            <Input id="namaToko" name="namaToko" label="Nama toko" defaultValue={awal.namaToko}
              maxLength={80} galat={galat.namaToko} required />
            <Input id="whatsappToko" name="whatsappToko" label="WhatsApp toko (opsional)" type="tel" defaultValue={awal.whatsappToko ?? ""}
              autoComplete="tel" placeholder="08… atau +628…" maxLength={30} galat={galat.whatsappToko} />
          </div>
          <Input id="alamatToko" name="alamatToko" label="Alamat toko (opsional)" defaultValue={awal.alamatToko ?? ""}
            autoComplete="street-address" maxLength={240} galat={galat.alamatToko} />
        </Kartu>

        <Kartu>
          <h2 className="mb-3 flex items-center gap-2 font-bold text-brand-900">
            <Clock3 className="size-5" aria-hidden="true" />Jam operasional
          </h2>
          <div className="grid-form">
            <Input id="jamBuka" name="jamBuka" label="Jam buka (WIB)" type="time" defaultValue={awal.jamBuka} galat={galat.jamBuka} required />
            <Input id="jamTutup" name="jamTutup" label="Jam tutup (WIB)" type="time" defaultValue={awal.jamTutup} galat={galat.jamTutup} required />
          </div>
        </Kartu>

        <Kartu className="grid min-w-0 gap-4 2xl:col-span-2">
          <h2 className="flex items-center gap-2 font-bold text-brand-900">
            <Truck className="size-5" aria-hidden="true" />Pengantaran
          </h2>
          <div className="grid-form">
            <div className="grid content-start gap-1">
              <Input id="minimumAntar" name="minimumAntar" label="Minimum belanja antar (Rp)" inputMode="numeric"
                defaultValue={awal.minimumAntar} galat={galat.minimumAntar} aria-describedby="aturan-minimum-antar" required />
              <p id="aturan-minimum-antar" className="text-sm text-sekunder">Isi 0 untuk menghapus minimum belanja antar.</p>
            </div>
            <div className="grid content-start gap-1">
              <Input id="ambangGratisOngkir" name="ambangGratisOngkir" label="Ambang gratis ongkir (Rp)" inputMode="numeric"
                defaultValue={awal.ambangGratisOngkir} galat={galat.ambangGratisOngkir} aria-describedby="aturan-gratis-ongkir" required />
              <p id="aturan-gratis-ongkir" className="text-sm text-sekunder">Gratis ongkir berlaku jika subtotal di atas nominal ini.</p>
            </div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-(--jarak-kontrol)">
            {awal.zona.map((zona, i) => {
              const nama = zona.id + "-nama";
              const ongkir = zona.id + "-ongkir";
              const wilayah = zona.id + "-wilayah";
              return (
                <fieldset key={zona.id} className="grid min-w-0 content-start gap-3 rounded-kartu border border-brand-200 bg-brand-50 px-3 pt-2 pb-3">
                  <legend className="px-1 font-bold text-brand-900">Zona {i + 1}</legend>
                  <Input id={nama} name={nama} label="Nama zona" defaultValue={zona.nama} maxLength={80} galat={galat[nama]} required />
                  <Input id={ongkir} name={ongkir} label="Tarif (Rp)" defaultValue={zona.ongkir} inputMode="numeric" galat={galat[ongkir]} required />
                  <div className="grid gap-1">
                    <label htmlFor={wilayah} className="font-semibold">Wilayah</label>
                    <p id={wilayah + "-info"} className="text-sm text-sekunder">Satu nama wilayah per baris.</p>
                    <textarea id={wilayah} name={wilayah} defaultValue={zona.wilayah.join("\n")} rows={4}
                      aria-invalid={!!galat[wilayah]} aria-describedby={`${wilayah}-info${galat[wilayah] ? ` ${wilayah}-galat` : ""}`}
                      className={`w-full min-w-0 rounded-kontrol border bg-permukaan px-3 py-2 ${galat[wilayah] ? "border-galat" : "border-sekunder"}`} />
                    {galat[wilayah] && <LencanaStatus id={wilayah + "-galat"} jenis="galat">{galat[wilayah]}</LencanaStatus>}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </Kartu>

        <Kartu className="grid min-w-0 gap-3 2xl:col-span-2">
          <h2 className="flex items-center gap-2 font-bold text-brand-900">
            <Banknote className="size-5" aria-hidden="true" />Rekening transfer manual
          </h2>
          <p className="text-sm text-sekunder">Rekening tampil pada status pesanan baru yang memilih transfer manual simulasi.</p>
          <div className="grid-form">
            <Input id="bank" name="bank" label="Bank" defaultValue={awal.rekening?.bank} maxLength={80} galat={galat.bank} />
            <Input id="nomor" name="nomor" label="Nomor rekening" inputMode="numeric" defaultValue={awal.rekening?.nomor} maxLength={30} galat={galat.nomor} />
            <Input id="atasNama" name="atasNama" label="Atas nama" defaultValue={awal.rekening?.atasNama} maxLength={100} galat={galat.atasNama} />
          </div>
        </Kartu>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Tombol type="submit" className="w-full sm:w-auto" memuat={menyimpan}>{menyimpan ? "Menyimpan…" : "Simpan pengaturan"}</Tombol>
        <p role="status" className="text-sm font-semibold text-brand-700">{!gagal && hasil?.pesan}</p>
      </div>
    </form>
  );
}
