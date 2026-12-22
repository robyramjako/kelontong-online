"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Kartu, LencanaStatus } from "@/components/ui/dasar";
import { useKeranjang } from "@/lib/keranjang";
import { formatJumlah, hargaPromo, kategoriProduk, keRibuan, rupiah, type Produk } from "@/lib/produk";
import { AksiJumlahProduk } from "./aksi-jumlah-produk";
import { IlustrasiProduk, KartuProduk } from "./kartu-produk";

export function DetailProduk({ produk, serupa }: { produk: Produk; serupa: Produk[] }) {
  const langkah = keRibuan(produk.qtyStep);
  const stok = keRibuan(produk.stockQty);
  const [waktu, setWaktu] = useState(0);
  useEffect(() => {
    const perbarui = () => setWaktu(Date.now());
    const awal = window.setTimeout(perbarui, 0);
    const timer = window.setInterval(perbarui, 30_000);
    return () => { window.clearTimeout(awal); window.clearInterval(timer); };
  }, []);
  const { items } = useKeranjang();
  const jumlah = new Map(items.map((item) => [item.productId, item.qty]));
  const promo = hargaPromo(produk, waktu);
  const kategori = produk.isBundle ? "Paket sembako" : kategoriProduk.find((k) => k.id === produk.kategori)?.nama;
  const habis = !langkah || stok < langkah;
  return (
    <div className="katalog grid gap-(--jarak-bagian)">
      <nav aria-label="Jejak navigasi" className="flex flex-wrap items-center gap-x-2 text-sm text-sekunder">
        <Link href="/#katalog" className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">Katalog</Link>
        {kategori && <><span aria-hidden="true">/</span><Link href={`/?kategori=${encodeURIComponent(produk.kategori)}#katalog`} className="inline-flex min-h-11 items-center hover:underline">{kategori}</Link></>}
        <span aria-hidden="true">/</span><span aria-current="page">{produk.name}</span>
      </nav>
      <div className="grid min-w-0 items-start gap-(--gutter) md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Kartu className="detail-produk__gambar"><IlustrasiProduk produk={produk} /></Kartu>
        <Kartu className="grid min-w-0 gap-3">
          <h1 className="font-bold text-brand-900">{produk.name}</h1>
          <p className="text-xl font-bold text-brand-900">{rupiah(promo ?? produk.price)} <span className="text-sm font-normal text-sekunder">/ {produk.unit}</span></p>
          {promo && <p className="text-sm text-sekunder">Harga normal <del>{rupiah(produk.price)}</del></p>}
          <LencanaStatus jenis={habis ? "peringatan" : "sukses"}>{habis ? "Stok habis" : `Sisa ${formatJumlah(stok / 1000)} ${produk.unit}`}</LencanaStatus>
          <p className="text-sm text-sekunder">Kelipatan jual {formatJumlah(langkah / 1000)} {produk.unit}.</p>
          <AksiJumlahProduk produk={produk} qty={jumlah.get(produk.id) ?? "0"} harga={promo ?? produk.price} />
          <details className="group border-t border-garis pt-2">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-semibold text-brand-700 hover:underline">Deskripsi produk<ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" /></summary>
            <p className="pb-2 text-sm text-sekunder">{produk.name} tersedia di bagian {kategori ?? "katalog"} Kelontong Online. Harga dihitung per {produk.unit} dan jumlah dipilih dalam kelipatan {formatJumlah(langkah / 1000)} {produk.unit}. Pesanan bisa diantar atau diambil di toko.</p>
          </details>
        </Kartu>
      </div>
      {serupa.length > 0 && (
        <section aria-labelledby="produk-serupa">
          <h2 id="produk-serupa" className="mb-3 font-bold text-brand-900">Produk serupa</h2>
          <ul className="grid-katalog">
            {serupa.map((p) => <KartuProduk key={p.id} produk={p} sekarang={waktu} qtyDalamKeranjang={jumlah.get(p.id) ?? "0"} heading="h3" />)}
          </ul>
        </section>
      )}
    </div>
  );
}
