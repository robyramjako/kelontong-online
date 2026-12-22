"use client";

import { Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Tombol } from "@/components/ui/dasar";
import { StepperJumlah } from "@/components/ui/stepper-jumlah";
import { tambahProduk, ubahJumlahProduk } from "@/lib/keranjang";
import { bacaJumlahMasukan } from "@/lib/ringkasan-keranjang";
import { formatJumlah, keRibuan, rupiah, type Produk } from "@/lib/produk";

export function AksiJumlahProduk({ produk, qty, harga, rapat = false }: {
  produk: Produk; qty: string; harga: number; rapat?: boolean;
}) {
  const id = useId();
  const wadah = useRef<HTMLDivElement>(null);
  const [galat, setGalat] = useState("");
  const [pesan, setPesan] = useState("");
  const [menunggu, setMenunggu] = useState(false);
  const jumlah = keRibuan(qty);
  const langkah = keRibuan(produk.qtyStep);
  const stok = keRibuan(produk.stockQty);
  const habis = !langkah || stok < langkah;
  const labelTambah = rapat ? "Tambah" : "Tambah ke keranjang";

  async function simpan(nilai: number, mulai = false) {
    setMenunggu(true);
    setGalat("");
    const hasil = await (mulai ? tambahProduk(produk) : ubahJumlahProduk(produk, nilai));
    setMenunggu(false);
    if ("galat" in hasil) {
      setGalat(hasil.galat);
      return;
    }
    setGalat("");
    setPesan(hasil.qty ? `${produk.name} sekarang ${formatJumlah(hasil.qty)} ${produk.unit} di keranjang.` : `${produk.name} dihapus dari keranjang.`);
    if (mulai || !hasil.qty) requestAnimationFrame(() => wadah.current?.querySelector<HTMLElement>(hasil.qty ? "input" : "button")?.focus());
  }

  function ketik(teks: string) {
    const nilai = bacaJumlahMasukan(teks);
    if (nilai === null) {
      setGalat("Masukkan jumlah dengan paling banyak tiga angka desimal.");
      return;
    }
    void simpan(nilai);
  }

  return (
    <div ref={wadah} aria-busy={menunggu} className={rapat ? "mt-auto grid min-w-0 gap-1" : "grid min-w-0 gap-2"}>
      {jumlah ? (
        <>
          <StepperJumlah label={`jumlah ${produk.name}`} satuan={produk.unit} jumlah={jumlah}
            kelipatan={langkah} minimum={0} maksimum={stok} onChange={simpan} disabled={menunggu} rapat={rapat}
            edit={{ onCommit: ketik, onDraft: () => setGalat(""), galatId: galat ? id : undefined }} />
          <p className="text-sm font-semibold text-brand-900">Subtotal <output aria-live="polite">{rupiah(Math.round(harga * jumlah / 1000))}</output></p>
        </>
      ) : (
        <Tombol varian={rapat ? "sekunder" : "utama"} className={rapat ? "kartu-katalog__tombol w-full text-sm" : "w-full sm:w-fit sm:justify-self-start"}
          disabled={habis} memuat={menunggu} aria-label={habis ? `Habis: ${produk.name}` : `${labelTambah}: ${produk.name}, ${formatJumlah(langkah / 1000)} ${produk.unit}`}
          onClick={() => { void simpan(langkah, true); }}>
          {!habis && <Plus aria-hidden="true" className="size-4 shrink-0" />}{habis ? "Habis" : labelTambah}
        </Tombol>
      )}
      {galat && <p id={id} role="alert" className="text-xs font-semibold text-galat">{galat}</p>}
      <p role="status" className="sr-only">{pesan}</p>
    </div>
  );
}
