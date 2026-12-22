"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tombol } from "@/components/ui/dasar";
import { isiKeranjangLagi } from "@/lib/keranjang";
import type { BarangBeliLagi } from "@/lib/pesanan";

export function BeliLagi({ token }: { token: string }) {
  const router = useRouter();
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");
  const [catatan, setCatatan] = useState<string[] | null>(null);

  async function beli() {
    setMemuat(true);
    setGalat("");
    try {
      const respons = await fetch(`/api/pesanan/${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi: "beli-lagi" }),
      });
      const data = await respons.json() as { barang?: BarangBeliLagi[]; pesan?: string };
      if (!respons.ok || !data.barang) throw new Error(data.pesan ?? "Barang belum bisa dimasukkan. Coba lagi.");
      if (!data.barang.length) throw new Error("Barang dari pesanan ini sudah tidak tersedia.");
      const hasil = await isiKeranjangLagi(data.barang);
      if (hasil.galat) setGalat(hasil.galat);
      else if (hasil.catatan?.length) setCatatan(hasil.catatan);
      else router.push("/keranjang");
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Barang belum bisa dimasukkan. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div>
      {catatan ? (
        <>
          <ul aria-live="polite" className="mb-2 list-disc pl-5 text-sm text-sekunder">{catatan.map((pesan) => <li key={pesan}>{pesan}</li>)}</ul>
          <Link href="/keranjang" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">Lihat keranjang</Link>
        </>
      ) : (
        <Tombol varian="sekunder" memuat={memuat} onClick={beli}>
          <RotateCcw aria-hidden="true" className="size-4" />Beli Lagi
        </Tombol>
      )}
      {galat && <p role="alert" className="mt-2 text-sm text-galat">{galat}</p>}
    </div>
  );
}
