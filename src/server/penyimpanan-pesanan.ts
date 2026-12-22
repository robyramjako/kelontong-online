import "server-only";
import { and, desc, eq, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { customers, orders, paymentProofs, rateLimits } from "@/db/schema";
import { statusBisaBatal, polaIdPesanan, polaToken, type BarangBeliLagi, type DetailPesanan, type RingkasPesanan } from "@/lib/pesanan";
import { bolehUbahEstimasi, langkahAdmin, selesaiDitangani, waktuInputWib } from "@/lib/admin-pesanan";
import { keRibuan } from "@/lib/produk";
import { objek, type PesananTersimpan } from "./checkout";
import { bacaPesananNeon, identitasPesanan, pulihkanPersediaan } from "./data-pesanan";
import { bukaDatabase, denganTransaksi, type PembacaDatabase, type TransaksiDatabase } from "./neon";

import type { BuktiTransferValid } from "./validasi-bukti-transfer";

function ringkas(p: PesananTersimpan): RingkasPesanan {
  return { token: p.publicToken, kode: p.orderCode, status: p.status, type: p.type, total: p.total, createdAt: p.createdAt };
}

function detail(p: PesananTersimpan): DetailPesanan {
  return {
    ...ringkas(p),
    paymentMethod: p.paymentMethod, paymentStatus: p.paymentStatus, statusBukti: p.statusBukti, customerName: p.customerName,
    zoneName: p.zoneName, areaName: p.areaName, address: p.address, placedOutsideHours: p.placedOutsideHours,
    estimatedAt: p.estimatedAt, completedAt: p.completedAt, cancelReason: p.cancelReason, updatedAt: p.updatedAt,
    subtotal: p.subtotal, discount: p.discount, shippingFee: p.shippingFee,
    items: p.items.map(({ name, unit, qty, unitPrice, lineTotal }) => ({ name, unit, qty, unitPrice, lineTotal })),
  };
}

function milikAkun(firebaseUid: string) {
  return or(
    eq(orders.customerFirebaseUid, firebaseUid),
    and(isNull(orders.customerFirebaseUid), eq(customers.firebaseUid, firebaseUid)),
  );
}

function pemilik(firebaseUid?: string) {
  return or(
    and(isNull(orders.customerId), isNull(orders.customerFirebaseUid)),
    firebaseUid ? milikAkun(firebaseUid) : undefined,
  );
}

async function pesananDariToken(token: string, firebaseUid?: string, db?: PembacaDatabase) {
  if (!polaToken.test(token)) return null;
  const [p] = await bacaPesananNeon(db ?? bukaDatabase(), and(eq(orders.publicToken, token), pemilik(firebaseUid)));
  return p ?? null;
}

export async function statusPesanan(token: string, firebaseUid?: string) {
  const p = await pesananDariToken(token, firebaseUid);
  return p ? detail(p) : null;
}

export async function dataHalamanStatus(token: string, firebaseUid?: string) {
  const p = await pesananDariToken(token, firebaseUid);
  return p ? { awal: detail(p), pengaturan: p.pengaturanSaatPesan } : null;
}

async function daftarRingkas(filter?: SQL): Promise<RingkasPesanan[]> {
  const daftar = await bukaDatabase().select({
    token: orders.publicToken, kode: orders.orderCode, status: orders.status, type: orders.type,
    total: orders.total, createdAt: orders.createdAt,
  }).from(orders).leftJoin(customers, eq(customers.id, orders.customerId)).where(filter)
    .orderBy(desc(orders.createdAt));
  return daftar.map((pesanan) => ({ ...pesanan, createdAt: pesanan.createdAt.toISOString() }));
}

export async function riwayatPesanan(tokens: string[], firebaseUid?: string) {
  return tokens.length ? daftarRingkas(and(inArray(orders.publicToken, tokens), pemilik(firebaseUid))) : [];
}

export async function riwayatAkun(firebaseUid: string) {
  return daftarRingkas(milikAkun(firebaseUid));
}

export async function barangBeliLagi(token: string, firebaseUid?: string): Promise<BarangBeliLagi[] | null> {
  const p = await pesananDariToken(token, firebaseUid);
  if (!p) return null;

  const barang = new Map<string, BarangBeliLagi>();
  for (const item of p.items) {
    const productId = item.bundleId ?? item.productId;
    if (!productId) continue;
    const qty = keRibuan(barang.get(productId)?.qty ?? "0") + keRibuan(item.qty);
    barang.set(productId, { productId, qty: String(qty / 1000), nama: item.name, satuan: item.unit });
  }
  return [...barang.values()];
}

export async function periksaUnggahBukti(token: string, firebaseUid?: string) {
  const pesanan = await pesananDariToken(token, firebaseUid);
  if (!pesanan) return { status: 404 } as const;
  if (pesanan.paymentMethod !== "transfer_manual" || pesanan.status !== "menunggu_pembayaran"
    || pesanan.paymentStatus !== "belum_dibayar") {
    return { status: 409, pesan: "Bukti belum dapat diunggah untuk pesanan ini. Periksa status pesanan." } as const;
  }
  const batas = 10;
  const jendelaBaru = sql`${rateLimits.windowStartedAt} <= now() - interval '1 minute'`;
  const [hitungan] = await bukaDatabase().insert(rateLimits).values({ key: `bukti:${pesanan.id}`, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${jendelaBaru} then 1 else ${rateLimits.count} + 1 end`,
        windowStartedAt: sql`case when ${jendelaBaru} then now() else ${rateLimits.windowStartedAt} end`,
      },
      setWhere: or(jendelaBaru, lt(rateLimits.count, batas)),
    }).returning({ count: rateLimits.count });
  return hitungan ? { status: 200 } as const
    : { status: 429, pesan: "Percobaan unggah terlalu sering. Tunggu satu menit lalu coba lagi." } as const;
}

async function tutupBuktiMenunggu(tx: TransaksiDatabase, orderId: string, waktu: Date) {
  await tx.update(paymentProofs).set({ reviewStatus: "dibatalkan", reviewedAt: waktu })
    .where(and(eq(paymentProofs.orderId, orderId), eq(paymentProofs.reviewStatus, "menunggu_verifikasi")));
}

type PerubahanPesanan = { aksi: "batal" | "bayar" } | { aksi: "bukti"; bukti: BuktiTransferValid };
type BalasanPerubahan = { status: 200; pesanan: DetailPesanan } | { status: 404 | 409; pesan: string };

export function ubahPesanan(token: string, perubahan: PerubahanPesanan, firebaseUid?: string): Promise<BalasanPerubahan> {
  return denganTransaksi(async (tx) => {
    const pesanan = await pesananDariToken(token, firebaseUid, tx);
    if (!pesanan) return { status: 404, pesan: "Pesanan tidak ditemukan. Periksa kembali tautannya." };
    if (perubahan.aksi === "batal") {
      if (pesanan.status === "dibatalkan") return { status: 200, pesanan: detail(pesanan) };
      const waktu = new Date(Math.max(Date.now(), Date.parse(pesanan.updatedAt) + 1));
      const paymentStatus = pesanan.paymentStatus === "menunggu_verifikasi" ? "belum_dibayar" : pesanan.paymentStatus;
      const [batal] = await tx.update(orders).set({
        status: "dibatalkan", paymentStatus, updatedAt: waktu, cancelledBy: "pembeli",
      }).where(and(eq(orders.id, pesanan.id), inArray(orders.status, statusBisaBatal))).returning({ id: orders.id });
      if (!batal) return { status: 409, pesan: "Pesanan sudah diproses. Hubungi toko bila perlu mengubah." };
      await pulihkanPersediaan(tx, pesanan.id, pesanan.voucherId);
      await tutupBuktiMenunggu(tx, pesanan.id, waktu);
      const statusBukti = pesanan.statusBukti === "menunggu_verifikasi" ? "dibatalkan" : pesanan.statusBukti;
      return { status: 200, pesanan: detail({ ...pesanan, status: "dibatalkan", paymentStatus, statusBukti, updatedAt: waktu.toISOString() }) };
    }
    const metode = perubahan.aksi === "bayar" ? "midtrans" : "transfer_manual";
    if (perubahan.aksi === "bayar" && pesanan.paymentMethod === metode && pesanan.paymentStatus === "lunas" && pesanan.status !== "dibatalkan") {
      return { status: 200, pesanan: detail(pesanan) };
    }
    if (pesanan.paymentMethod !== metode || pesanan.status !== "menunggu_pembayaran" || pesanan.paymentStatus !== "belum_dibayar") {
      return { status: 409, pesan: "Pembayaran ini sudah berubah. Periksa status pesanan sebelum mencoba lagi." };
    }
    if (perubahan.aksi === "bukti") {
      const { mime, data } = perubahan.bukti;
      await tx.insert(paymentProofs).values({ orderId: pesanan.id, contentType: mime, data });
      pesanan.paymentStatus = "menunggu_verifikasi";
      pesanan.statusBukti = "menunggu_verifikasi";
    } else {
      pesanan.paymentStatus = "lunas";
      pesanan.status = "baru";
    }
    const waktu = new Date(Math.max(Date.now(), Date.parse(pesanan.updatedAt) + 1));
    await tx.update(orders).set({
      status: pesanan.status, paymentStatus: pesanan.paymentStatus, updatedAt: waktu,
    }).where(eq(orders.id, pesanan.id));
    return { status: 200, pesanan: detail({ ...pesanan, updatedAt: waktu.toISOString() }) };
  }, ["payment_proofs_one_pending_per_order"]);
}

export async function cariPesananAdmin(id: string) {
  const [pesanan] = await bacaPesananNeon(bukaDatabase(), identitasPesanan(id));
  return pesanan;
}

export function ubahPesananAdmin(id: string, body: unknown) {
  return denganTransaksi(async (tx) => {
    const [p] = await tx.select().from(orders).where(identitasPesanan(id)).for("update");
    if (!p) return { status: 404, pesan: "Pesanan tidak ditemukan." };
    const { aksi, estimasi, alasan, versi, buktiId } = objek(body);
    const sekarang = Date.now();
    if (versi !== p.updatedAt.toISOString() || selesaiDitangani(p.status)) {
      return { status: 409, pesan: "Pesanan sudah berubah. Muat ulang detailnya sebelum mencoba lagi." };
    }

    const langkah = langkahAdmin(p.status, p.type);
    if (aksi === "estimasi") {
      if (!bolehUbahEstimasi(p.status)) return { status: 409, pesan: "Estimasi bisa diisi setelah pesanan diterima." };
      const waktu = typeof estimasi === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(estimasi)
        ? Date.parse(estimasi + ":00+07:00") : NaN;
      if (!Number.isFinite(waktu) || waktu <= sekarang || waktuInputWib(new Date(waktu).toISOString()) !== estimasi) {
        return { status: 422, pesan: "Pilih tanggal dan jam estimasi setelah waktu sekarang (WIB)." };
      }
      p.estimatedAt = new Date(waktu);
    } else if (aksi === "terima-bukti" || aksi === "tolak-bukti") {
      if (p.status !== "menunggu_pembayaran" || p.paymentMethod !== "transfer_manual"
        || p.paymentStatus !== "menunggu_verifikasi") {
        return { status: 409, pesan: "Bukti transfer sudah berubah. Muat ulang detailnya." };
      }
      if (buktiId !== undefined && (typeof buktiId !== "string" || !polaIdPesanan.test(buktiId))) {
        return { status: 422, pesan: "Bukti transfer tidak valid. Muat ulang detail pesanan." };
      }
      const diterima = aksi === "terima-bukti";
      const [ditinjau] = await tx.update(paymentProofs).set({
        reviewStatus: diterima ? "diterima" : "ditolak",
        reviewedAt: new Date(sekarang),
      }).where(and(eq(paymentProofs.orderId, p.id), eq(paymentProofs.reviewStatus, "menunggu_verifikasi"),
        typeof buktiId === "string" ? eq(paymentProofs.id, buktiId) : undefined)).returning({ id: paymentProofs.id });
      if (!ditinjau) return { status: 409, pesan: "Bukti transfer sudah berubah. Muat ulang detailnya." };
      p.paymentStatus = diterima ? "lunas" : "belum_dibayar";
      if (diterima) p.status = "baru";
    } else if (aksi === "batal") {
      const alasanBatal = typeof alasan === "string" ? alasan.trim() : "";
      if (alasanBatal.length < 5 || alasanBatal.length > 500) {
        return { status: 422, pesan: "Isi alasan pembatalan, minimal 5 karakter dan maksimal 500 karakter." };
      }
      p.cancelReason = alasanBatal;
      if (p.paymentStatus === "menunggu_verifikasi") p.paymentStatus = "belum_dibayar";
      p.status = "dibatalkan";
    } else if (langkah && aksi === langkah.aksi) {
      p.status = langkah.aksi;
      if (p.status === "selesai") {
        p.completedAt = new Date(sekarang);
        if (p.paymentMethod === "cod") p.paymentStatus = "lunas";
      }
    } else {
      return { status: 422, pesan: "Tindakan ini tidak tersedia untuk status pesanan sekarang." };
    }

    await tx.update(orders).set({
      status: p.status, paymentStatus: p.paymentStatus, cancelReason: p.cancelReason,
      estimatedAt: p.estimatedAt, completedAt: p.completedAt,
      updatedAt: new Date(Math.max(sekarang, p.updatedAt.getTime() + 1)),
      cancelledBy: aksi === "batal" ? "admin" : undefined,
    }).where(eq(orders.id, p.id));
    if (aksi === "batal") {
      await pulihkanPersediaan(tx, p.id, p.voucherId ?? undefined);
      await tutupBuktiMenunggu(tx, p.id, new Date(sekarang));
    }
    return { status: 200, pesan: aksi === "terima-bukti" ? "Bukti transfer diterima." : aksi === "tolak-bukti" ? "Bukti transfer ditolak." : "Perubahan pesanan tersimpan." };
  });
}
