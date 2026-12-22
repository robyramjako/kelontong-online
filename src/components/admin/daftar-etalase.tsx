"use client";

import { PackageOpen, SearchX } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Input, Kartu, LencanaStatus, Tombol } from "@/components/ui/dasar";
import { tanggalWib } from "@/lib/admin-pesanan";
import { kanalEtalase, type PakaiVersi, type Paket, type PilihanProdukPaket, type Voucher } from "@/lib/etalase";
import { formatJumlah, kategoriProduk, rupiah, type Produk } from "@/lib/produk";
import { DialogEtalase } from "./dialog-etalase";
import { KeadaanKosongAdmin } from "./keadaan-kosong";

type Daftar =
  | { jenis: "produk"; produk: PakaiVersi<Produk>[] }
  | { jenis: "paket"; paket: PakaiVersi<Paket>[]; produk: PilihanProdukPaket[] }
  | { jenis: "voucher"; waktu: number; voucher: PakaiVersi<Voucher & { terpakai: number }>[] };

const nama = { produk: "Produk dan stok", paket: "Paket sembako", voucher: "Voucher" };
const bandingkan = new Intl.Collator("id-ID");

function Baris({ judul, rincian, aktif, kendala, tombol }: { kendala?: string; judul: string; rincian: ReactNode; aktif: boolean; tombol: ReactNode }) {
  return (
    <li>
      <Kartu className="grid h-full min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-start gap-x-3 gap-y-1">
            <h2 className="text-base font-bold break-words text-brand-900">{judul}</h2>
            <LencanaStatus jenis={!aktif ? "info" : kendala ? "peringatan" : "sukses"}>{!aktif ? "Nonaktif" : kendala ?? "Aktif"}</LencanaStatus>
          </div>
          <div className="grid min-w-0 gap-1 text-sm break-words text-sekunder">{rincian}</div>
        </div>
        <div className="max-sm:[&>button]:w-full sm:justify-self-end">{tombol}</div>
      </Kartu>
    </li>
  );
}

export function DaftarEtalase(data: Daftar) {
  const [cari, aturCari] = useState("");
  const [kategori, aturKategori] = useState("");
  const [pesan, setPesan] = useState("");
  const { jenis } = data;
  const pilihanProduk = data.jenis === "paket" ? [...data.produk].sort((a, b) => bandingkan.compare(a.name, b.name)) : [];

  function selesai(pesan: string) {
    setPesan(pesan);
    if (jenis !== "voucher" && typeof BroadcastChannel !== "undefined") {
      const kanal = new BroadcastChannel(kanalEtalase);
      kanal.postMessage("diperbarui");
      kanal.close();
    }
  }

  const hasilProduk = data.jenis === "produk" ? [...data.produk].sort((a, b) => bandingkan.compare(a.name, b.name)).filter((p) =>
    (!kategori || p.kategori === kategori) && p.name.toLocaleLowerCase("id-ID").includes(cari.trim().toLocaleLowerCase("id-ID")),
  ) : [];
  const jumlah = data.jenis === "produk" ? hasilProduk.length : data.jenis === "paket" ? data.paket.length : data.voucher.length;
  const memakaiFilter = data.jenis === "produk" && Boolean(cari.trim() || kategori);
  const produkPerId = new Map(pilihanProduk.map((p) => [p.id, p]));

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 max-sm:[&>button]:w-full">
        <h1 className="font-bold text-brand-900">{nama[jenis]}</h1>
        <DialogEtalase data={jenis === "paket" ? { jenis, produk: pilihanProduk } : { jenis }} onSimpan={selesai} />
      </div>
      {data.jenis === "produk" && (
        <Kartu className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:items-end">
          <Input id="cari-produk-admin" label="Cari produk" type="search" placeholder="Mis. gula atau minyak" className="placeholder:text-sekunder" value={cari} onChange={(e) => aturCari(e.target.value)} />
          <div className="grid min-w-0 gap-1">
            <label htmlFor="kategori-produk-admin" className="font-semibold">Kategori</label>
            <select id="kategori-produk-admin" value={kategori} onChange={(e) => aturKategori(e.target.value)}
              className="min-h-11 min-w-0 rounded-kontrol border border-sekunder bg-permukaan px-3 py-2">
              {kategoriProduk.map((k) => <option key={k.id} value={k.id}>{k.id ? k.nama : "Semua kategori"}</option>)}
            </select>
          </div>
        </Kartu>
      )}
      <div role="status" className="mb-2 text-sm text-sekunder">
        {pesan && <p className="font-semibold text-brand-700">{pesan}</p>}
        <p>{jumlah} {jenis}</p>
      </div>
      {!jumlah && (
        <KeadaanKosongAdmin ikon={memakaiFilter ? SearchX : PackageOpen}
          judul={memakaiFilter ? "Produk tidak ditemukan" : `Belum ada ${jenis}`}
          pesan={memakaiFilter ? "Coba nama atau kategori lain." : `Pilih Tambah ${jenis} untuk mengisi daftar ini.`}>
          {memakaiFilter && (
            <Tombol className="mt-1" varian="sekunder" onClick={() => {
              aturCari(""); aturKategori(""); document.getElementById("cari-produk-admin")?.focus();
            }}>Atur ulang filter</Tombol>
          )}
        </KeadaanKosongAdmin>
      )}
      {jumlah > 0 && (
        <ul aria-label={`Daftar ${jenis}`} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,25rem),1fr))] gap-3">
          {hasilProduk.map((p) => (
            <Baris key={p.id} judul={p.name} aktif={p.isActive}
              kendala={Number(p.stockQty) < Number(p.qtyStep) ? "Stok habis" : undefined}
              tombol={<DialogEtalase data={{ jenis: "produk", item: p }} onSimpan={selesai} />}
              rincian={<>
                <p>{kategoriProduk.find((k) => k.id === p.kategori)?.nama} · <strong className="text-brand-900">{rupiah(p.price)}</strong> / {p.unit}</p>
                <p>Stok {formatJumlah(Number(p.stockQty))} {p.unit} · Kelipatan {formatJumlah(Number(p.qtyStep))} {p.unit}</p>
                {p.promoPrice && p.promoStartsAt && p.promoEndsAt && (
                  <p>Promo {rupiah(p.promoPrice)} · {tanggalWib(p.promoStartsAt)}–{tanggalWib(p.promoEndsAt)}</p>
                )}
              </>} />
          ))}
          {data.jenis === "paket" && data.paket.map((p) => (
            <Baris key={p.id} judul={p.name} aktif={p.isActive}
              tombol={<DialogEtalase data={{ jenis: "paket", item: p, produk: pilihanProduk }} onSimpan={selesai} />}
              rincian={<>
                <p className="font-bold text-brand-900">{rupiah(p.price)} / paket</p>
                <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                  {p.items.map(({ productId, qty }) => {
                    const barang = produkPerId.get(productId);
                    return <li key={productId}><strong>{formatJumlah(Number(qty))} {barang?.unit}</strong> {barang?.name ?? "Produk tidak tersedia"}{barang && !barang.isActive ? " · Nonaktif" : ""}</li>;
                  })}
                </ul>
              </>} />
          ))}
          {data.jenis === "voucher" && data.voucher.map((v) => (
            <Baris key={v.id} judul={v.kode} aktif={v.aktif}
              kendala={data.waktu >= Date.parse(v.akhir) ? "Kedaluwarsa"
                : data.waktu < Date.parse(v.mulai) ? "Belum berlaku"
                : v.terpakai >= v.kuota ? "Kuota habis" : undefined}
              tombol={<DialogEtalase data={{ jenis: "voucher", item: v }} onSimpan={selesai} />}
              rincian={<>
                <p>Potongan <strong className="text-brand-900">{v.jenis === "persen" ? `${v.nilai}%` : rupiah(v.nilai)}</strong> · Minimum belanja {rupiah(v.minimum)}</p>
                <p>{tanggalWib(v.mulai)}–{tanggalWib(v.akhir)} · {v.terpakai} dari {v.kuota} pemakaian</p>
              </>} />
          ))}
        </ul>
      )}
    </>
  );
}
