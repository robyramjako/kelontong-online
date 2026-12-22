import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, eq, getTableColumns, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { bundleItems, bundles, products, vouchers } from "@/db/schema";
import { waktuInputWib } from "@/lib/admin-pesanan";
import { satuanProduk, type HasilSimpan, type IsiPaket, type JenisEtalase, type PakaiVersi } from "@/lib/etalase";
import { kategoriProduk, keRibuan, type Produk } from "@/lib/produk";
import { bukaDatabase, denganTransaksi, galatPostgres, type TransaksiDatabase } from "./neon";

// Versi baris PostgreSQL juga berubah ketika checkout mengubah stok atau pemakaian voucher.
const versiBaris = sql<string>`xmin::text`;
const kolomPilihan = {
  id: products.id, name: products.name, unit: products.unit, qtyStep: products.qtyStep, isActive: products.isActive,
};

export async function produkAdmin(): Promise<PakaiVersi<Produk>[]> {
  const daftar = await bukaDatabase().select({
    ...kolomPilihan, versi: versiBaris, kategori: products.category, price: products.price, stockQty: products.stockQty,
    promoPrice: products.promoPrice, promoStartsAt: products.promoStartsAt, promoEndsAt: products.promoEndsAt,
  }).from(products).orderBy(asc(products.name), asc(products.id));
  return daftar.map(({ promoPrice, promoStartsAt, promoEndsAt, ...p }) => ({
    ...p, promoPrice: promoPrice ?? undefined, promoStartsAt: promoStartsAt?.toISOString(), promoEndsAt: promoEndsAt?.toISOString(),
  }));
}

export async function paketAdmin() {
  const db = bukaDatabase();
  const [daftar, komponen, produk] = await Promise.all([
    db.select({ id: bundles.id, name: bundles.name, price: bundles.price, isActive: bundles.isActive, versi: versiBaris }).from(bundles).orderBy(asc(bundles.name), asc(bundles.id)),
    db.select().from(bundleItems).orderBy(asc(bundleItems.productId)),
    db.select(kolomPilihan).from(products).orderBy(asc(products.name), asc(products.id)),
  ]);
  const isi = new Map<string, IsiPaket[]>();
  for (const { bundleId, productId, qty } of komponen) {
    const baris = isi.get(bundleId) ?? [];
    baris.push({ productId, qty });
    isi.set(bundleId, baris);
  }
  return { produk, paket: daftar.map((paket) => ({ ...paket, items: isi.get(paket.id) ?? [] })) };
}

export async function voucherAdmin() {
  const daftar = await bukaDatabase().select({ ...getTableColumns(vouchers), versi: versiBaris })
    .from(vouchers).orderBy(asc(vouchers.code));
  return daftar.map((v) => ({
    id: v.id, versi: v.versi, kode: v.code, jenis: v.type, nilai: v.value, minimum: v.minPurchase,
    kuota: v.quota, terpakai: v.usedCount, mulai: v.startsAt.toISOString(), akhir: v.endsAt.toISOString(), aktif: v.isActive,
  }));
}

class GalatForm extends Error {
  constructor(pesan: string, readonly kolom?: string, readonly baris?: number) {
    super(pesan);
  }
}

const idValid = z.uuid();
const formatDesimal = z.string().regex(/^\d{1,7}(?:\.\d{1,3})?$/);
const formatBulat = z.string().regex(/^\d{1,10}$/);
const namaValid = z.string().min(2).max(80).refine((nama) => ![...nama].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127));
const formatWaktu = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
const kodeValid = z.string().regex(/^[A-Z0-9_-]{1,32}$/);
const satuanValid = z.enum(satuanProduk);
const jenisVoucher = z.enum(["persen", "nominal"]);

function teks(form: FormData, nama: string) {
  const nilai = form.get(nama);
  return typeof nilai === "string" ? nilai.trim() : "";
}

function angka(teks: string, kolom: string, label: string, minimum: number, maks = 2_147_483_647) {
  const nilai = Number(teks);
  if (!formatBulat.safeParse(teks).success || nilai < minimum || nilai > maks) {
    throw new GalatForm(`Isi ${label} dengan angka bulat dari ${minimum.toLocaleString("id-ID")} sampai ${maks.toLocaleString("id-ID")}.`, kolom);
  }
  return nilai;
}

function desimal(teks: string, kolom: string, label: string, minimum: number, maks: number, baris?: number) {
  const masukan = teks.replace(",", ".");
  const angka = keRibuan(masukan);
  if (!formatDesimal.safeParse(masukan).success || angka < minimum || angka > maks) {
    throw new GalatForm(`Isi ${label} ${minimum ? "lebih dari nol" : "nol atau lebih"} hingga ${(maks / 1000).toLocaleString("id-ID")}, dengan maksimal 3 angka desimal.`, kolom, baris);
  }
  return angka;
}

function periode(form: FormData, mulai: string, akhir: string, label: string) {
  const [awal, selesai] = [mulai, akhir].map((kolom) => {
    const nilai = teks(form, kolom);
    const ms = formatWaktu.safeParse(nilai).success ? Date.parse(nilai + ":00+07:00") : NaN;
    if (!Number.isFinite(ms) || waktuInputWib(new Date(ms).toISOString()) !== nilai) {
      throw new GalatForm(`Isi tanggal dan jam mulai serta akhir ${label} dalam WIB.`, kolom);
    }
    return new Date(ms);
  });
  if (awal >= selesai) throw new GalatForm(`Waktu akhir ${label} harus setelah waktu mulai.`, akhir);
  return [awal, selesai] as const;
}

function nama(form: FormData, label: string) {
  const nilai = teks(form, "name");
  if (!namaValid.safeParse(nilai).success) throw new GalatForm(`Isi nama ${label} dengan 2 sampai 80 karakter teks.`, "name");
  return nilai;
}

function aktif(form: FormData) {
  const nilai = form.get("aktif");
  if (nilai !== null && nilai !== "on") throw new GalatForm("Pilih status aktif yang valid.", "aktif");
  return nilai === "on";
}

function produkDariForm(form: FormData) {
  const name = nama(form, "produk");
  const category = teks(form, "kategori");
  const unit = satuanValid.safeParse(teks(form, "unit"));
  if (!category || !kategoriProduk.some((k) => k.id === category)) throw new GalatForm("Pilih kategori produk.", "kategori");
  if (!unit.success) throw new GalatForm("Pilih satuan produk.", "unit");
  const price = angka(teks(form, "price"), "price", "harga produk", 1);
  const stockQty = desimal(teks(form, "stockQty"), "stockQty", "stok", 0, 9_999_999_999);
  const qtyStep = desimal(teks(form, "qtyStep"), "qtyStep", "kelipatan jual", 1, 999_999);
  const [harga, mulai, akhir] = ["promoPrice", "promoStartsAt", "promoEndsAt"].map((kolom) => teks(form, kolom));
  const promoPrice = harga || mulai || akhir ? angka(harga, "promoPrice", "harga promo", 1) : null;
  if (promoPrice !== null && promoPrice >= price) throw new GalatForm("Harga promo harus lebih rendah dari harga normal.", "promoPrice");
  const [promoStartsAt, promoEndsAt] = promoPrice === null ? [null, null] : periode(form, "promoStartsAt", "promoEndsAt", "promo");
  return {
    name, category, unit: unit.data, price, stockQty: String(stockQty / 1000), qtyStep: String(qtyStep / 1000),
    promoPrice, promoStartsAt, promoEndsAt, isActive: aktif(form), updatedAt: new Date(),
  };
}

async function isiPaket(tx: TransaksiDatabase, form: FormData, bundleId: string) {
  const ids = form.getAll("isiProduk");
  const jumlah = form.getAll("isiJumlah");
  if (!ids.length || ids.length > 200 || ids.length !== jumlah.length) {
    throw new GalatForm("Isi paket harus terdiri dari 1 sampai 200 produk.");
  }
  const idProduk = ids.map((id, i) => {
    if (typeof id !== "string" || !idValid.safeParse(id).success) {
      throw new GalatForm(`Pilih produk untuk isi paket baris ${i + 1}.`, "isiProduk", i);
    }
    return id;
  });
  const produk = await tx.select(kolomPilihan).from(products).where(inArray(products.id, idProduk));
  const dipilih = new Set<string>();
  return idProduk.map((productId, i) => {
    const p = produk.find((barang) => barang.id === productId);
    if (!p) throw new GalatForm(`Pilih produk untuk isi paket baris ${i + 1}.`, "isiProduk", i);
    if (dipilih.has(p.id)) throw new GalatForm(`${p.name} sudah dipilih. Gabungkan jumlahnya dalam satu baris.`, "isiProduk", i);
    const nilai = jumlah[i];
    const qty = desimal(typeof nilai === "string" ? nilai.trim() : "", "isiJumlah", `jumlah ${p.name}`, 1, 9_999_999_999, i);
    if (qty % keRibuan(p.qtyStep) !== 0) throw new GalatForm(`Jumlah ${p.name} harus mengikuti kelipatan ${Number(p.qtyStep).toLocaleString("id-ID")} ${p.unit}.`, "isiJumlah", i);
    dipilih.add(p.id);
    return { bundleId, productId, qty: String(qty / 1000) };
  });
}

function voucherDariForm(form: FormData) {
  const code = teks(form, "kode").toUpperCase();
  if (!kodeValid.safeParse(code).success) throw new GalatForm("Isi kode voucher dengan maksimal 32 huruf, angka, tanda hubung, atau garis bawah.", "kode");
  const jenis = jenisVoucher.safeParse(teks(form, "jenis"));
  if (!jenis.success) throw new GalatForm("Pilih jenis potongan voucher.", "jenis");
  const persen = jenis.data === "persen";
  const value = angka(teks(form, "nilai"), "nilai", persen ? "persentase potongan" : "nominal potongan", 1, persen ? 100 : undefined);
  const minPurchase = angka(teks(form, "minimum"), "minimum", "minimum belanja", 0);
  const quota = angka(teks(form, "kuota"), "kuota", "batas pemakaian", 1);
  const [startsAt, endsAt] = periode(form, "mulai", "akhir", "voucher");
  return { code, type: jenis.data, value, minPurchase, quota, startsAt, endsAt, isActive: aktif(form) };
}

function slugBaru(jenis: "produk" | "paket", nama: string, id: string) {
  const bagian = nama.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").slice(0, 24).replace(/^-|-$/g, "");
  return [jenis, bagian, id].filter(Boolean).join("-");
}

const konflik = "Data atau stok baru saja berubah. Tutup dialog, muat ulang daftar, lalu coba lagi.";

export async function simpanEtalase(jenis: JenisEtalase, form: FormData): Promise<HasilSimpan> {
  try {
    if (!(form instanceof FormData)) throw new GalatForm("Isi formulir sebelum menyimpan.");
    const lama = teks(form, "id");
    const versi = teks(form, "versi");
    if (lama && (!idValid.safeParse(lama).success || !/^\d{1,10}$/.test(versi))) {
      throw new GalatForm("Data ini tidak valid. Muat ulang daftar lalu coba lagi.");
    }
    const id = lama || randomUUID();

    await denganTransaksi(async (tx) => {
      if (jenis === "produk") {
        const produk = produkDariForm(form);
        if (lama) {
          const [diubah] = await tx.update(products).set(produk)
            .where(and(eq(products.id, id), eq(versiBaris, versi))).returning({ id: products.id });
          if (!diubah) throw new GalatForm(konflik);
        } else {
          await tx.insert(products).values({ id, slug: slugBaru(jenis, produk.name, id), ...produk });
        }
      } else if (jenis === "paket") {
        const paket = { name: nama(form, "paket"), price: angka(teks(form, "price"), "price", "harga paket", 1), isActive: aktif(form) };
        const komponen = await isiPaket(tx, form, id);
        if (lama) {
          const [diubah] = await tx.update(bundles).set(paket)
            .where(and(eq(bundles.id, id), eq(versiBaris, versi))).returning({ id: bundles.id });
          if (!diubah) throw new GalatForm(konflik);
          await tx.delete(bundleItems).where(eq(bundleItems.bundleId, id));
        } else {
          await tx.insert(bundles).values({ id, slug: slugBaru(jenis, paket.name, id), ...paket });
        }
        await tx.insert(bundleItems).values(komponen);
      } else {
        const voucher = voucherDariForm(form);
        const [duplikat] = await tx.select({ id: vouchers.id }).from(vouchers)
          .where(and(ne(vouchers.id, id), eq(sql`upper(${vouchers.code})`, voucher.code))).limit(1);
        if (duplikat) throw new GalatForm("Kode voucher sudah digunakan.", "kode");
        if (lama) {
          const [diubah] = await tx.update(vouchers).set(voucher)
            .where(and(eq(vouchers.id, id), eq(versiBaris, versi))).returning({ id: vouchers.id });
          if (!diubah) throw new GalatForm(konflik);
        } else {
          await tx.insert(vouchers).values({ id, ...voucher });
        }
      }
    });

    return { ok: true, pesan: `${{ produk: "Produk", paket: "Paket", voucher: "Voucher" }[jenis]} berhasil disimpan.` };
  } catch (error) {
    if (error instanceof GalatForm) return { pesan: error.message, kolom: error.kolom, baris: error.baris };
    if (jenis === "voucher" && galatPostgres(error)?.kode === "23505") {
      return { pesan: "Kode voucher sudah digunakan.", kolom: "kode" };
    }
    console.error("Penyimpanan etalase gagal.");
    return { pesan: "Perubahan belum bisa disimpan. Coba lagi." };
  }
}
