"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input, Kartu, Tombol } from "@/components/ui/dasar";
import { bolehUbahEstimasi, langkahAdmin, perubahanPesananChannel, selesaiDitangani, waktuInputWib } from "@/lib/admin-pesanan";
import type { CaraTerima } from "@/lib/checkout";
import type { StatusPesanan } from "@/lib/pesanan";

export function AksiPesanan({ id, status, cara, estimasi, versi, buktiMenunggu }: {
  id: string; status: StatusPesanan; cara: CaraTerima; estimasi: string | null; versi: string; buktiMenunggu?: string;
}) {
  const router = useRouter();
  const [sedang, setSedang] = useState("");
  const [menyegarkan, mulaiPembaruan] = useTransition();
  const sibuk = !!sedang || menyegarkan;
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [kolomGalat, setKolomGalat] = useState<"estimasi" | "alasan" | null>(null);
  const [dialog, setDialog] = useState(false);
  const langkah = langkahAdmin(status, cara);

  async function jalankan(aksi: string, data: Record<string, string> = {}) {
    if (sibuk) return;
    setSedang(aksi);
    setGalat("");
    setKolomGalat(null);
    setPesan("");
    try {
      const respons = await fetch(`/api/pesanan/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi, versi, ...data }),
      });
      if (respons.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const hasil = await respons.json() as { pesan: string };
      if (!respons.ok) {
        setGalat(hasil.pesan);
        if (respons.status === 422 && aksi === "estimasi") setKolomGalat("estimasi");
        if (respons.status === 422 && aksi === "batal") setKolomGalat("alasan");
        if (respons.status === 409) mulaiPembaruan(() => router.refresh());
        return;
      }
      setDialog(false);
      setPesan(hasil.pesan);
      mulaiPembaruan(() => router.refresh());
      if (typeof BroadcastChannel !== "undefined") {
        const kanal = new BroadcastChannel(perubahanPesananChannel);
        kanal.postMessage("diperbarui");
        kanal.close();
      }
    } catch {
      setGalat("Perubahan belum bisa disimpan. Coba lagi.");
    } finally {
      setSedang("");
    }
  }

  function kirim(event: FormEvent<HTMLFormElement>, aksi: "estimasi" | "batal", kolom: "estimasi" | "alasan") {
    event.preventDefault();
    void jalankan(aksi, { [kolom]: String(new FormData(event.currentTarget).get(kolom) ?? "") });
  }

  return (
    <Kartu>
      <h2 className="mb-3 font-bold text-brand-900">Tindakan pesanan</h2>
      {selesaiDitangani(status) ? <p className="text-sm text-sekunder">Pesanan sudah ditutup.</p> : (
        <div className="grid gap-4">
          {buktiMenunggu && (
            <div className="grid gap-2">
              <h3 className="font-semibold">Verifikasi bukti transfer</h3>
              <div className="flex flex-wrap gap-2">
                <Tombol disabled={sibuk} memuat={sedang === "terima-bukti"} onClick={() => void jalankan("terima-bukti", { buktiId: buktiMenunggu })}>Terima</Tombol>
                <Tombol varian="sekunder" disabled={sibuk} memuat={sedang === "tolak-bukti"} onClick={() => void jalankan("tolak-bukti", { buktiId: buktiMenunggu })}>Tolak</Tombol>
              </div>
            </div>
          )}
          {langkah && <Tombol disabled={sibuk} memuat={sedang === langkah.aksi} onClick={() => void jalankan(langkah.aksi)}>{langkah.label}</Tombol>}
          {bolehUbahEstimasi(status) && (
            <form className="grid gap-2 border-t border-garis pt-4" onSubmit={(event) => kirim(event, "estimasi", "estimasi")}>
              <Input key={estimasi ?? "baru"} id="estimasi-admin" type="datetime-local" name="estimasi"
                label={cara === "antar" ? "Estimasi tiba (WIB)" : "Estimasi siap diambil (WIB)"}
                defaultValue={estimasi ? waktuInputWib(estimasi) : undefined} galat={kolomGalat === "estimasi" ? galat : undefined} required disabled={sibuk} />
              <Tombol type="submit" varian="sekunder" disabled={sibuk} memuat={sedang === "estimasi"}>Simpan estimasi</Tombol>
            </form>
          )}
          <div className="border-t border-garis pt-4">
            <Dialog terbuka={dialog} onTerbuka={(nilai) => {
              if (!sibuk) { setGalat(""); setDialog(nilai); }
            }} judul="Batalkan pesanan?" deskripsi="Alasan pembatalan akan terlihat oleh pembeli."
              pemicu={<Tombol varian="sekunder" disabled={sibuk} className="text-galat">Batalkan pesanan</Tombol>}>
              <form className="grid gap-3" onSubmit={(event) => kirim(event, "batal", "alasan")}>
                <div className="grid gap-1">
                  <label htmlFor="alasan-admin" className="font-semibold">Alasan pembatalan</label>
                  <textarea id="alasan-admin" name="alasan" rows={3} required minLength={5} maxLength={500}
                    aria-describedby={kolomGalat === "alasan" && galat ? "batas-alasan galat-pembatalan-admin" : "batas-alasan"}
                    aria-invalid={kolomGalat === "alasan" && !!galat} disabled={sibuk}
                    className="w-full rounded-kontrol border border-sekunder bg-permukaan px-3 py-2" />
                  <p id="batas-alasan" className="text-sm text-sekunder">Minimal 5 karakter.</p>
                </div>
                {galat && <p role="alert" id="galat-pembatalan-admin" className="text-sm font-semibold text-galat">{galat}</p>}
                <div className="flex flex-wrap gap-2">
                  <Tombol varian="sekunder" disabled={sibuk} onClick={() => setDialog(false)}>Kembali</Tombol>
                  <Tombol type="submit" memuat={sedang === "batal"} className="w-full border-galat sm:w-auto bg-galat enabled:hover:bg-galat/90">Ya, batalkan pesanan</Tombol>
                </div>
              </form>
            </Dialog>
          </div>
        </div>
      )}
      {galat && !dialog && kolomGalat !== "estimasi" && <p role="alert" className="mt-3 text-sm font-semibold text-galat">{galat}</p>}
      <div role="status" className={pesan ? "mt-3 text-sm font-semibold text-brand-700" : "sr-only"}>{pesan}</div>
    </Kartu>
  );
}
