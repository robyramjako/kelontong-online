"use client";

import { useSyncExternalStore } from "react";
import type { CaraTerima } from "./checkout";

const kunci = "kelontong_cara_terima";
const peristiwa = "kelontong:caraterima";
let sementara: CaraTerima | undefined;

function bacaCara(): CaraTerima {
  if (sementara) return sementara;
  try { return localStorage.getItem(kunci) === "ambil" ? "ambil" : "antar"; }
  catch { return "antar"; }
}

function dengar(ubah: () => void) {
  window.addEventListener(peristiwa, ubah);
  window.addEventListener("storage", ubah);
  return () => { window.removeEventListener(peristiwa, ubah); window.removeEventListener("storage", ubah); };
}

export function useCaraTerimaToko() {
  return useSyncExternalStore(dengar, bacaCara, () => "antar" as CaraTerima);
}

export function pilihCaraTerimaToko(cara: CaraTerima) {
  try { localStorage.setItem(kunci, cara); sementara = undefined; }
  catch { sementara = cara; }
  window.dispatchEvent(new Event(peristiwa));
}
