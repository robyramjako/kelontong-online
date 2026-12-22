import { CircleAlert, CircleCheck, Coffee, Droplet, Egg, Package, Soup, Wheat } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { AksiJumlahProduk } from "./aksi-jumlah-produk";
import { formatJumlah, hargaPromo, keRibuan, rupiah, type Produk } from "@/lib/produk";

type Rupa = {
  label: string;
  kemasan: "sachet" | "botol" | "kotak" | "telur";
  warna: "mint" | "hijau" | "madu" | "jingga" | "pekat";
  Ikon: typeof Package;
};

const rupa: Record<string, Rupa> = {
  "air-mineral": { label: "Air", kemasan: "botol", warna: "mint", Ikon: Droplet },
  "beras-pandan-wangi": { label: "Beras", kemasan: "sachet", warna: "hijau", Ikon: Wheat },
  "biskuit-kelapa": { label: "Biskuit", kemasan: "sachet", warna: "jingga", Ikon: Soup },
  "garam-dapur": { label: "Garam", kemasan: "sachet", warna: "mint", Ikon: Package },
  "gula-pasir": { label: "Gula", kemasan: "sachet", warna: "madu", Ikon: Package },
  "kacang-panggang": { label: "Kacang", kemasan: "sachet", warna: "jingga", Ikon: Soup },
  "kopi-susu-bubuk": { label: "Kopi", kemasan: "sachet", warna: "pekat", Ikon: Coffee },
  "mi-instan-goreng": { label: "Mi", kemasan: "sachet", warna: "jingga", Ikon: Soup },
  "minyak-goreng-curah": { label: "Minyak", kemasan: "botol", warna: "madu", Ikon: Droplet },
  "roti-tawar": { label: "Roti", kemasan: "sachet", warna: "jingga", Ikon: Wheat },
  "sabun-cuci-piring": { label: "Sabun", kemasan: "botol", warna: "hijau", Ikon: Droplet },
  "susu-uht-cokelat": { label: "Susu", kemasan: "kotak", warna: "jingga", Ikon: Coffee },
  "teh-celup": { label: "Teh", kemasan: "kotak", warna: "mint", Ikon: Coffee },
  "telur-ayam": { label: "Telur", kemasan: "telur", warna: "jingga", Ikon: Egg },
  "tepung-terigu": { label: "Terigu", kemasan: "sachet", warna: "mint", Ikon: Wheat },
  "tisu-dapur": { label: "Tisu", kemasan: "kotak", warna: "mint", Ikon: Package },
};

export function IlustrasiProduk({ produk, hemat = 0 }: { produk: Produk; hemat?: number }) {
  const { label, kemasan, warna, Ikon } = rupa[produk.id] ?? {
    label: produk.name.split(" ")[0],
    kemasan: "sachet",
    warna: "mint",
    Ikon: Package,
  };

  return (
    <div className="ilustrasi-produk" data-kategori={produk.kategori}>
      {hemat > 0 && (
        <span className="absolute top-1.5 left-1.5 z-10 rounded-md bg-madu px-2 py-0.5 text-xs font-bold text-teks-madu">
          Hemat {hemat}%
        </span>
      )}
      <div className="ilustrasi-produk__latar" data-promo={hemat > 0} aria-hidden="true" />
      <div className="kemasan-produk" data-bentuk={kemasan} data-warna={warna} aria-hidden="true">
        <div className="kemasan-produk__badan">
          {kemasan === "telur" ? (
            <div className="kemasan-produk__ikon flex gap-0.5">
              <Egg className="size-4" /><Egg className="size-4" /><Egg className="size-4" />
            </div>
          ) : (
            <Ikon className="kemasan-produk__ikon size-5" strokeWidth={1.75} />
          )}
          <span className="kemasan-produk__label">{label}</span>
        </div>
      </div>
    </div>
  );
}

export function KartuProduk({
  produk, sekarang, qtyDalamKeranjang, heading: Judul = "h2",
}: {
  produk: Produk;
  sekarang: number;
  qtyDalamKeranjang: string;
  heading?: "h2" | "h3" | "h4";
}) {
  const judul = useId();
  const hargaAktif = hargaPromo(produk, sekarang);
  const hemat = hargaAktif ? Math.round((1 - hargaAktif / produk.price) * 100) : 0;
  const stok = keRibuan(produk.stockQty);
  const habis = stok < keRibuan(produk.qtyStep);

  return (
    <li className="flex min-w-0">
      <article aria-labelledby={judul} className="kartu-katalog w-full">
        <IlustrasiProduk produk={produk} hemat={hemat} />
        <Judul id={judul} className="kartu-katalog__nama font-bold"><Link href={`/produk/${encodeURIComponent(produk.id)}`} className="inline-flex min-h-8 items-center rounded-sm underline-offset-2 hover:underline">{produk.name}</Link></Judul>
        <div className="kartu-katalog__harga">
          <p className="text-harga leading-tight text-brand-900">{rupiah(hargaAktif ?? produk.price)}</p>
          <p className="flex flex-wrap justify-between gap-x-1 text-xs text-sekunder">
            <span><span aria-hidden="true">/ </span><span className="sr-only">per </span>{produk.unit}</span>
            {hargaAktif && <del><span className="sr-only">Harga normal </span>{rupiah(produk.price)}</del>}
          </p>
        </div>
        <p className={`mt-1 mb-2 flex items-start gap-1.5 text-xs leading-tight font-semibold ${habis ? "text-peringatan" : "text-brand-700"}`}>
          {habis ? <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" /> : <CircleCheck aria-hidden="true" className="size-3.5 shrink-0" />}
          {habis ? "Stok habis" : `Sisa ${formatJumlah(stok / 1000)} ${produk.unit}`}
        </p>
        <AksiJumlahProduk produk={produk} qty={qtyDalamKeranjang} harga={hargaAktif ?? produk.price} rapat />
      </article>
    </li>
  );
}
