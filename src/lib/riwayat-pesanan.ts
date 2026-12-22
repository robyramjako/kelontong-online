"use client";

import { useSyncExternalStore } from "react";
import { polaToken } from "./pesanan";

const kunci = "kelontong_orders";
const peristiwa = "kelontong_orders:berubah";

function baca() {
  try {
    return window.localStorage.getItem(kunci) ?? "[]";
  } catch {
    return "[]";
  }
}

function tokenValid(data: string): string[] {
  try {
    const nilai: unknown = JSON.parse(data);
    return Array.isArray(nilai)
      ? [...new Set(nilai.filter((token): token is string => typeof token === "string" && polaToken.test(token)))].slice(0, 20)
      : [];
  } catch {
    return [];
  }
}

function dengarkan(kabari: () => void) {
  function dariTabLain(event: StorageEvent) {
    if (event.key === kunci || event.key === null) kabari();
  }
  window.addEventListener("storage", dariTabLain);
  window.addEventListener(peristiwa, kabari);
  return () => {
    window.removeEventListener("storage", dariTabLain);
    window.removeEventListener(peristiwa, kabari);
  };
}

export function useRiwayatPesanan() {
  const data = useSyncExternalStore(dengarkan, baca, () => null);
  return data === null ? null : tokenValid(data);
}

export function ingatPesanan(token: string) {
  try {
    const riwayat = tokenValid(baca()).filter((lama) => lama !== token);
    window.localStorage.setItem(kunci, JSON.stringify([token, ...riwayat].slice(0, 20)));
    window.dispatchEvent(new Event(peristiwa));
    return true;
  } catch {
    return false;
  }
}
