"use client";

import { useSyncExternalStore } from "react";
import type { BarangBeliLagi } from "./pesanan";
import { formatJumlah, keRibuan, type Produk } from "./produk";
import type { JumlahBarangKeranjang, RingkasanKeranjang } from "./ringkasan-keranjang";

const kunci = "kelontong_cart";
const perubahan = "kelontong_cart:berubah";
const kosong = "[]";

type ItemKeranjang = { productId: string; qty: string; qtyStep: string };

function bacaPenyimpanan() {
  try {
    return window.localStorage.getItem(kunci) ?? kosong;
  } catch {
    return kosong;
  }
}

function itemValid(item: unknown): item is ItemKeranjang {
  if (!item || typeof item !== "object") return false;
  return (
    "productId" in item && typeof item.productId === "string" &&
    "qty" in item && typeof item.qty === "string" && keRibuan(item.qty) > 0 &&
    "qtyStep" in item && typeof item.qtyStep === "string" && keRibuan(item.qtyStep) > 0
  );
}

function uraiKeranjang(data: string): ItemKeranjang[] {
  try {
    const nilai: unknown = JSON.parse(data);
    return Array.isArray(nilai) ? nilai.filter(itemValid) : [];
  } catch {
    return [];
  }
}

function dengarKeranjang(kabari: () => void) {
  function dariTabLain(event: StorageEvent) {
    if (event.key === kunci || event.key === null) kabari();
  }

  window.addEventListener("storage", dariTabLain);
  window.addEventListener(perubahan, kabari);
  return () => {
    window.removeEventListener("storage", dariTabLain);
    window.removeEventListener(perubahan, kabari);
  };
}

export function useKeranjang() {
  const data = useSyncExternalStore(dengarKeranjang, bacaPenyimpanan, () => null);
  const items = uraiKeranjang(data ?? kosong);
  return { items, jumlah: items.length, siap: data !== null };
}

type HasilPerubahan = { qty: number; disesuaikan?: boolean; ringkasan: RingkasanKeranjang } | { galat: string; gangguan?: true };

export async function mintaRingkasanKeranjang(
  items: JumlahBarangKeranjang[], ubah?: string, signal?: AbortSignal,
): Promise<RingkasanKeranjang> {
  const respons = await fetch("/api/keranjang", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: items.map(({ productId, qty }) => ({ productId, qty })), ubah }),
    cache: "no-store",
    signal,
  });
  if (!respons.ok && respons.status !== 422) throw new Error("Keranjang belum bisa diperiksa. Coba lagi.");
  return respons.json();
}

let antrean = Promise.resolve();
type Gangguan = { galat: string; gangguan: true };

async function antrePerubahan<T>(jalankan: () => Promise<T>): Promise<T | Gangguan> {
  try {
    if (navigator.locks) return await navigator.locks.request(kunci, jalankan);
    const berikutnya = antrean.then(jalankan);
    antrean = berikutnya.then(() => undefined, () => undefined);
    return await berikutnya;
  } catch {
    return { galat: "Keranjang belum bisa diperiksa atau disimpan. Coba lagi.", gangguan: true };
  }
}

function simpanDraf(awal: string, items: Map<string, ItemKeranjang>): Gangguan | undefined {
  if ((window.localStorage.getItem(kunci) ?? kosong) !== awal) {
    return { galat: "Keranjang berubah di tab lain. Coba lagi.", gangguan: true };
  }
  window.localStorage.setItem(kunci, JSON.stringify([...items.values()]));
  window.dispatchEvent(new Event(perubahan));
}

async function periksaPerubahan(
  items: Map<string, ItemKeranjang>, productId: string, hitung: (sebelumnya: number) => number, bolehSesuaikan = false,
): Promise<HasilPerubahan> {
  const sebelumnya = keRibuan(items.get(productId)?.qty ?? "0");
  const diinginkan = hitung(sebelumnya);
  if (!Number.isSafeInteger(diinginkan) || diinginkan < 0 || diinginkan > 9_999_999_999) {
    return { galat: "Jumlah barang tidak valid." };
  }
  function periksa(jumlah: number) {
    const usulan = new Map<string, JumlahBarangKeranjang>(items);
    if (jumlah > 0) usulan.set(productId, { productId, qty: String(jumlah / 1000) });
    else usulan.delete(productId);
    return mintaRingkasanKeranjang([...usulan.values()], productId);
  }

  let jumlah = diinginkan;
  let ringkasan = await periksa(jumlah);
  let baris = ringkasan.baris.find((item) => item.productId === productId);
  if (bolehSesuaikan && baris?.galat && baris.produk) {
    const langkah = keRibuan(baris.produk.qtyStep);
    const maksimal = Math.min(baris.stok, jumlah);
    const disesuaikan = langkah ? Math.floor(maksimal / langkah) * langkah : 0;
    if (disesuaikan > sebelumnya && disesuaikan < jumlah) {
      jumlah = disesuaikan;
      ringkasan = await periksa(jumlah);
      baris = ringkasan.baris.find((item) => item.productId === productId);
    }
  }
  if (baris?.galat) return { galat: baris.galat };
  if (jumlah > 0 && !baris?.produk) return { galat: "Barang tidak tersedia." };

  if (baris?.produk) {
    items.set(productId, { productId, qty: String(baris.qty / 1000), qtyStep: baris.produk.qtyStep });
  } else {
    items.delete(productId);
  }
  return { qty: (baris?.qty ?? 0) / 1000, disesuaikan: jumlah !== diinginkan, ringkasan };
}

function simpanPerubahan(productId: string, hitung: (sebelumnya: number) => number): Promise<HasilPerubahan> {
  return antrePerubahan(async () => {
    const awal = window.localStorage.getItem(kunci) ?? kosong;
    const items = new Map(uraiKeranjang(awal).map((item) => [item.productId, item]));
    const hasil = await periksaPerubahan(items, productId, hitung);
    if ("galat" in hasil) return hasil;
    return simpanDraf(awal, items) ?? hasil;
  });
}

export function tambahProduk(produk: Produk) {
  return simpanPerubahan(produk.id, (lama) => lama + keRibuan(produk.qtyStep));
}

export function ubahJumlahProduk(produk: Produk, jumlah: number) {
  return simpanPerubahan(produk.id, () => jumlah);
}

export function hapusProduk(productId: string) {
  return simpanPerubahan(productId, () => 0);
}

export function selesaikanKeranjang(barang: Pick<ItemKeranjang, "productId" | "qty">[]) {
  try {
    const dikirim = new Map(barang.map(({ productId, qty }) => [productId, keRibuan(qty)]));
    const items = uraiKeranjang(window.localStorage.getItem(kunci) ?? kosong);
    const sisa = items.flatMap((item) => {
      const qty = keRibuan(item.qty) - (dikirim.get(item.productId) ?? 0);
      return qty > 0 ? [{ ...item, qty: String(qty / 1000) }] : [];
    });
    window.localStorage.setItem(kunci, JSON.stringify(sisa));
    window.dispatchEvent(new Event(perubahan));
    return true;
  } catch {
    return false;
  }
}

const kunciCatatan = "kelontong_cart:catatan_beli_lagi";

export async function isiKeranjangLagi(barang: BarangBeliLagi[]): Promise<{ galat?: string; catatan?: string[] }> {
  return antrePerubahan(async () => {
    const awal = window.localStorage.getItem(kunci) ?? kosong;
    const items = new Map(uraiKeranjang(awal).map((item) => [item.productId, item]));
    const catatan: string[] = [];
    let adaTambahan = false;
    for (const p of barang) {
      const hasil = await periksaPerubahan(items, p.productId, (lama) => lama + keRibuan(p.qty), true);
      if ("galat" in hasil) {
        catatan.push(`${p.nama} dilewati. ${hasil.galat}`);
        continue;
      }
      adaTambahan = true;
      if (hasil.disesuaikan) {
        const produk = hasil.ringkasan.baris.find((item) => item.productId === p.productId)?.produk;
        catatan.push(`Jumlah ${produk?.name ?? p.nama} di keranjang disesuaikan menjadi ${formatJumlah(hasil.qty)} ${produk?.unit ?? p.satuan} sesuai stok.`);
      }
    }
    if (adaTambahan) {
      const galat = simpanDraf(awal, items);
      if (galat) return galat;
    }
    try {
      window.sessionStorage.setItem(kunciCatatan, JSON.stringify(catatan));
      return {};
    } catch {
      return { catatan };
    }
  });
}

export function ambilCatatanKeranjang(): string[] {
  try {
    const data: unknown = JSON.parse(window.sessionStorage.getItem(kunciCatatan) ?? "[]");
    window.sessionStorage.removeItem(kunciCatatan);
    return Array.isArray(data) ? data.filter((teks): teks is string => typeof teks === "string") : [];
  } catch {
    return [];
  }
}
