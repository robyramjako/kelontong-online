"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { simpanDataEtalase } from "@/app/admin/(panel)/aksi-etalase";
import { Input, Tombol } from "@/components/ui/dasar";
import { Dialog } from "@/components/ui/dialog";
import { waktuInputWib } from "@/lib/admin-pesanan";
import { satuanProduk, type IsiPaket, type PakaiVersi, type Paket, type PilihanProdukPaket, type Voucher } from "@/lib/etalase";
import { kategoriProduk, type Produk } from "@/lib/produk";

type AtributGalat = (kolom: string, baris?: number) => { "aria-invalid"?: true; "aria-describedby"?: string };

type FormEtalase =
  | { jenis: "produk"; item?: PakaiVersi<Produk> }
  | { jenis: "paket"; item?: PakaiVersi<Paket>; produk: PilihanProdukPaket[] }
  | { jenis: "voucher"; item?: PakaiVersi<Voucher> };

const sebutan = { produk: "produk", paket: "paket", voucher: "voucher" };
const gayaSelect = "min-h-11 w-full min-w-0 rounded-kontrol border border-sekunder bg-permukaan px-3 py-2 aria-invalid:border-galat";
const opsiKategori = kategoriProduk.filter((k) => k.id);
const tanggal = (nilai?: string) => nilai ? waktuInputWib(nilai) : undefined;

function Pilihan({ label, nama, nilai, children, galat }: {
  label: string; nama: string; nilai?: string; children: ReactNode; galat: AtributGalat;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <select id={id} {...galat(nama)} name={nama} defaultValue={nilai ?? ""} required className={gayaSelect}>{children}</select>
    </div>
  );
}

function KolomProduk({ item, galat }: { item?: Produk; galat: AtributGalat }) {
  const id = useId();
  return (
    <>
      <Input id={id + "-nama"} {...galat("name")} name="name" label="Nama produk" minLength={2} maxLength={80} defaultValue={item?.name} required />
      <div className="grid-form">
        <Pilihan galat={galat} label="Kategori" nama="kategori" nilai={item?.kategori}>
          <option value="" disabled>Pilih kategori</option>
          {opsiKategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
        </Pilihan>
        <Pilihan galat={galat} label="Satuan" nama="unit" nilai={item?.unit}>
          <option value="" disabled>Pilih satuan</option>
          {satuanProduk.map((s) => <option key={s}>{s}</option>)}
        </Pilihan>
      </div>
      <Input id={id + "-harga"} {...galat("price")} name="price" label="Harga per satuan (Rp)" defaultValue={item?.price} inputMode="numeric" required />
      <div className="grid-form">
        <Input id={id + "-kelipatan"} name="qtyStep" label="Kelipatan jual" defaultValue={item?.qtyStep ?? "1"} inputMode="decimal" {...galat("qtyStep")} aria-describedby={[id + "-desimal", galat("qtyStep")["aria-describedby"]].filter(Boolean).join(" ")} required />
        <Input id={id + "-stok"} name="stockQty" label="Stok tersedia" defaultValue={item?.stockQty ?? "0"} inputMode="decimal" {...galat("stockQty")} aria-describedby={[id + "-desimal", galat("stockQty")["aria-describedby"]].filter(Boolean).join(" ")} required />
      </div>
      <p id={id + "-desimal"} className="text-sm text-sekunder">Maksimal 3 angka desimal, misalnya 0,5 kg.</p>
      <fieldset className="grid min-w-0 gap-3 rounded-kartu border border-garis px-3 pt-2 pb-3">
        <legend className="px-1 font-bold text-brand-900">Promo opsional</legend>
        <Input id={id + "-promo"} {...galat("promoPrice")} name="promoPrice" label="Harga promo (Rp)" defaultValue={item?.promoPrice} inputMode="numeric" />
        <Input id={id + "-mulai"} {...galat("promoStartsAt")} name="promoStartsAt" label="Mulai promo (WIB)" type="datetime-local" defaultValue={tanggal(item?.promoStartsAt)} />
        <Input id={id + "-akhir"} {...galat("promoEndsAt")} name="promoEndsAt" label="Akhir promo (WIB)" type="datetime-local" defaultValue={tanggal(item?.promoEndsAt)} />
      </fieldset>
    </>
  );
}

function KolomPaket({ item, produk, galat }: { item?: Paket; produk: PilihanProdukPaket[]; galat: AtributGalat }) {
  const id = useId();
  const awal = item?.items ?? [{ productId: "", qty: "" }];
  const [isi, setIsi] = useState<(IsiPaket & { kunci: number })[]>(() => awal.map((p, i) => ({ ...p, kunci: i })));
  const berikut = useRef(awal.length);

  return (
    <>
      <Input id={id + "-nama"} {...galat("name")} name="name" label="Nama paket" minLength={2} maxLength={80} defaultValue={item?.name} required />
      <Input id={id + "-harga"} {...galat("price")} name="price" label="Harga paket (Rp)" defaultValue={item?.price} inputMode="numeric" required />
      <fieldset className="grid min-w-0 gap-3 rounded-kartu border border-garis px-3 pt-2 pb-3">
        <legend className="px-1 font-bold text-brand-900">Isi paket</legend>
        <p className="text-sm text-sekunder">Paket tampil di katalog selama semua produk isinya aktif. Paket ditandai habis jika salah satu komponen tidak mencukupi.</p>
        {isi.map((baris, i) => {
          const pilihan = produk.find((p) => p.id === baris.productId);
          const nomor = i + 1;
          return (
            <div className="grid min-w-0 gap-2 rounded-kontrol bg-latar p-2" key={baris.kunci}>
              <label htmlFor={`${id}-produk-${nomor}`} className="font-semibold">Produk {nomor}</label>
              <select id={`${id}-produk-${nomor}`} {...galat("isiProduk", i)} name="isiProduk" value={baris.productId} required className={gayaSelect}
                onChange={(event) => {
                  const productId = event.target.value;
                  setIsi((lama) => lama.map((p) => p.kunci === baris.kunci ? { ...p, productId } : p));
                }}>
                <option value="" disabled>Pilih produk</option>
                {produk.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.unit}{p.isActive ? "" : " · Nonaktif"}</option>)}
              </select>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                <Input id={`${id}-jumlah-${nomor}`} {...galat("isiJumlah", i)} name="isiJumlah" label={`Jumlah produk ${nomor}${pilihan ? ` (${pilihan.unit})` : ""}`}
                  inputMode="decimal" defaultValue={baris.qty} required />
                <Tombol varian="sekunder" aria-label={`Hapus isi paket baris ${nomor}`} disabled={isi.length === 1}
                  onClick={() => setIsi((lama) => lama.filter((p) => p.kunci !== baris.kunci))} className="px-2">
                  <Trash2 aria-hidden="true" className="size-4" />
                </Tombol>
              </div>
              {pilihan && <p className="text-sm text-sekunder">Kelipatan {pilihan.qtyStep.replace(".", ",")} {pilihan.unit}.</p>}
            </div>
          );
        })}
        <Tombol varian="sekunder" disabled={isi.length >= 200} onClick={() => {
          const kunci = berikut.current++;
          setIsi((lama) => [...lama, { kunci, productId: "", qty: "" }]);
        }}><Plus aria-hidden="true" className="size-4" />Tambah isi paket</Tombol>
      </fieldset>
    </>
  );
}

function KolomVoucher({ item, galat }: { item?: Voucher; galat: AtributGalat }) {
  const id = useId();
  const [jenis, setJenis] = useState(item?.jenis ?? "persen");
  return (
    <>
      <Input id={id + "-kode"} {...galat("kode")} name="kode" label="Kode voucher" defaultValue={item?.kode} maxLength={32} autoCapitalize="characters" autoComplete="off" required />
      <div className="grid-form">
        <div className="grid gap-1">
          <label htmlFor={id + "-jenis"} className="font-semibold">Jenis potongan</label>
          <select id={id + "-jenis"} {...galat("jenis")} name="jenis" value={jenis} onChange={(e) => setJenis(e.target.value === "nominal" ? "nominal" : "persen")} className={gayaSelect}>
            <option value="persen">Persen</option><option value="nominal">Nominal</option>
          </select>
        </div>
        <Input id={id + "-nilai"} {...galat("nilai")} name="nilai" label={jenis === "persen" ? "Nilai potongan (%)" : "Nilai potongan (Rp)"} inputMode="numeric" defaultValue={item?.nilai} required />
        <Input id={id + "-minimum"} {...galat("minimum")} name="minimum" label="Minimum belanja (Rp)" inputMode="numeric" defaultValue={item?.minimum ?? 0} required />
        <Input id={id + "-kuota"} {...galat("kuota")} name="kuota" label="Batas pemakaian" inputMode="numeric" defaultValue={item?.kuota} required />
      </div>
      <Input id={id + "-mulai"} {...galat("mulai")} name="mulai" label="Mulai berlaku (WIB)" type="datetime-local" defaultValue={tanggal(item?.mulai)} required />
      <Input id={id + "-akhir"} {...galat("akhir")} name="akhir" label="Akhir berlaku (WIB)" type="datetime-local" defaultValue={tanggal(item?.akhir)} required />
    </>
  );
}

export function DialogEtalase({ data, onSimpan }: {
  data: FormEtalase; onSimpan: (pesan: string) => void;
}) {
  const [buka, setBuka] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState("");
  const [letak, setLetak] = useState<{ kolom?: string; baris?: number }>({});
  const idGalat = useId();
  const ringkasan = useRef<HTMLParagraphElement>(null);
  const [versiSaatBuka, setVersiSaatBuka] = useState("");
  const atributGalat: AtributGalat = (kolom, baris) =>
    galat && kolom === letak.kolom && baris === letak.baris ? { "aria-invalid": true, "aria-describedby": idGalat } : {};
  const { jenis, item } = data;
  const aktif = data.jenis === "voucher" ? data.item?.aktif : data.item?.isActive;
  const namaItem = data.jenis === "voucher" ? data.item?.kode : data.item?.name;

  useEffect(() => {
    if (galat) ringkasan.current?.focus();
  }, [galat]);

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (menyimpan) return;
    const form = new FormData(event.currentTarget);
    setMenyimpan(true);
    setGalat("");
    setLetak({});
    try {
      const hasil = await simpanDataEtalase(jenis, form);
      if (!hasil.ok) {
        setLetak({ kolom: hasil.kolom, baris: hasil.baris });
        setGalat(hasil.pesan);
        return;
      }
      setBuka(false);
      onSimpan(hasil.pesan);
    } catch {
      setGalat("Perubahan belum bisa disimpan. Coba lagi.");
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <Dialog terbuka={buka} onTerbuka={(nilai) => { if (!menyimpan) {
        if (nilai) setVersiSaatBuka(item?.versi ?? "");
        setGalat("");
        setBuka(nilai);
      } }}
      judul={item ? `Ubah ${sebutan[jenis]}` : `Tambah ${sebutan[jenis]}`}
      deskripsi={namaItem ? `Perbarui data ${namaItem}.` : `Isi data ${sebutan[jenis]} berikut.`}
      pemicu={item
        ? <Tombol varian="sekunder" aria-label={`Ubah ${namaItem}`}><Pencil aria-hidden="true" className="size-4" />Ubah</Tombol>
        : <Tombol><Plus aria-hidden="true" className="size-4" />Tambah {sebutan[jenis]}</Tombol>}>
      <form className="grid min-w-0 gap-3" onSubmit={kirim}>
        <input type="hidden" name="versi" value={versiSaatBuka} />
        <input type="hidden" name="id" value={item?.id ?? ""} />
        {galat && <p ref={ringkasan} id={idGalat} tabIndex={-1} role="alert" className="rounded-kontrol bg-latar-galat p-3 text-sm font-semibold text-galat">{galat}</p>}
        {data.jenis === "produk" && <KolomProduk galat={atributGalat} item={data.item} />}
        {data.jenis === "paket" && <KolomPaket galat={atributGalat} item={data.item} produk={data.produk} />}
        {data.jenis === "voucher" && <KolomVoucher galat={atributGalat} item={data.item} />}
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" name="aktif" {...atributGalat("aktif")} defaultChecked={aktif ?? true} className="size-6 accent-brand-700" />
          Aktif
        </label>
        <div className="flex flex-wrap justify-end gap-2 border-t border-garis pt-3">
          <Tombol varian="sekunder" disabled={menyimpan} onClick={() => setBuka(false)}>Tutup</Tombol>
          <Tombol type="submit" className="w-full sm:w-auto" memuat={menyimpan}>{menyimpan ? "Menyimpan…" : "Simpan"}</Tombol>
        </div>
      </form>
    </Dialog>
  );
}
