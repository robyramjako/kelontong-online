"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import type { RingkasAkun } from "./akun-pembeli";

let akun: RingkasAkun | null | undefined;
let ruteAktif: string | null = null;
let permintaan = 0;
const pendengar = new Set<() => void>();

export async function segarkanAkunPembeli() {
  const giliran = ++permintaan;
  try {
    const respons = await fetch("/api/akun/sesi", { cache: "no-store" });
    if (!respons.ok) return;
    const baru: RingkasAkun | null = await respons.json();
    if (giliran !== permintaan || (baru === null ? akun === null : baru.nama === akun?.nama)) return;
    akun = baru;
    pendengar.forEach((ubah) => ubah());
  } catch {
    // Pertahankan status terakhir sampai sesi berhasil diperiksa ulang.
  }
}

function dengar(ubah: () => void) {
  pendengar.add(ubah);
  if (pendengar.size === 1) window.addEventListener("focus", segarkanAkunPembeli);
  return () => {
    pendengar.delete(ubah);
    if (!pendengar.size) {
      ruteAktif = null;
      window.removeEventListener("focus", segarkanAkunPembeli);
    }
  };
}

export function useAkunPembeli() {
  const rute = usePathname();
  useEffect(() => {
    if (ruteAktif === rute) return;
    ruteAktif = rute;
    void segarkanAkunPembeli();
  }, [rute]);
  return useSyncExternalStore(dengar, () => akun, () => undefined);
}
