export type Produk = {
  id: string;
  name: string;
  kategori: string;
  unit: string;
  price: number;
  qtyStep: string;
  stockQty: string;
  isActive: boolean;
  isBundle?: boolean;
  promoPrice?: number;
  promoStartsAt?: string;
  promoEndsAt?: string;
};

export const kategoriProduk = [
  { id: "", nama: "Semua", ringkas: "Semua" },
  { id: "sembako", nama: "Sembako", ringkas: "Sembako" },
  { id: "makanan", nama: "Makanan", ringkas: "Makanan" },
  { id: "minuman", nama: "Minuman", ringkas: "Minuman" },
  { id: "kebutuhan-rumah", nama: "Kebutuhan rumah", ringkas: "Rumah" },
];

const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

export function formatJumlah(jumlah: number) {
  return angka.format(jumlah);
}

export function rupiah(harga: number) {
  return `Rp ${formatJumlah(harga)}`;
}

export function keRibuan(nilai: string) {
  if (!/^\d+(?:\.\d{1,3})?$/.test(nilai)) return 0;
  const ribuan = Math.round(Number(nilai) * 1000);
  return Number.isSafeInteger(ribuan) ? ribuan : 0;
}

export function hargaPromo(produk: Produk, waktu: number) {
  const { promoPrice, promoStartsAt, promoEndsAt, price } = produk;
  if (
    promoPrice && promoPrice < price &&
    promoStartsAt && promoEndsAt &&
    Date.parse(promoStartsAt) <= waktu && waktu < Date.parse(promoEndsAt)
  ) {
    return promoPrice;
  }
}
