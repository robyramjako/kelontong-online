"use client";

import { useSyncExternalStore } from "react";
import type { KonfigurasiCheckout } from "./checkout";
import { kanalPengaturanToko } from "./pengaturan-toko";

let data: KonfigurasiCheckout | null = null;
let permintaan = 0;
let hentikan: (() => void) | undefined;
const pelanggan = new Set<() => void>();

async function muatPengantaran() {
  const giliran = ++permintaan;
  try {
    const respons = await fetch("/api/toko", { cache: "no-store" });
    if (!respons.ok) return;
    const terbaru: KonfigurasiCheckout = await respons.json();
    if (giliran !== permintaan || data?.versi === terbaru.versi) return;
    data = terbaru;
    pelanggan.forEach((perbarui) => perbarui());
  } catch {
    // Pertahankan informasi terakhir saat koneksi terputus.
  }
}

function dengarkan(perbarui: () => void) {
  pelanggan.add(perbarui);
  if (!hentikan) {
    const saatTerlihat = () => { if (document.visibilityState === "visible") void muatPengantaran(); };
    const kanal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(kanalPengaturanToko);
    kanal?.addEventListener("message", muatPengantaran);
    document.addEventListener("visibilitychange", saatTerlihat);
    const timer = window.setInterval(saatTerlihat, 30_000);
    hentikan = () => {
      kanal?.close();
      document.removeEventListener("visibilitychange", saatTerlihat);
      window.clearInterval(timer);
      hentikan = undefined;
    };
    void muatPengantaran();
  }
  return () => {
    pelanggan.delete(perbarui);
    if (!pelanggan.size) hentikan?.();
  };
}

export function usePengantaran() {
  return useSyncExternalStore(dengarkan, () => data, () => null);
}
