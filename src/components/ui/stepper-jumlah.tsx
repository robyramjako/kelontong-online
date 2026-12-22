"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { formatJumlah } from "@/lib/produk";
import { Tombol } from "./dasar";

type StepperJumlahProps = {
  label: string;
  satuan: string;
  // Nilai dan batas dinyatakan dalam seperseribu satuan.
  jumlah: number;
  kelipatan: number;
  minimum: number;
  maksimum: number;
  onChange: (jumlah: number) => void;
  onBatasAtas?: () => void;
  edit?: { onCommit: (teks: string) => void; onDraft?: (teks: string) => void; galatId?: string };
  disabled?: boolean;
  rapat?: boolean;
};

export function StepperJumlah({
  label,
  satuan,
  jumlah,
  kelipatan,
  minimum,
  maksimum,
  onChange,
  onBatasAtas,
  edit,
  disabled,
  rapat = false,
}: StepperJumlahProps) {
  const [draf, setDraf] = useState<string | null>(null);
  const kurang = jumlah - kelipatan;
  const tambah = jumlah + kelipatan;
  const angka = formatJumlah(jumlah / 1000);

  return (
    <div role="group" aria-label={label} className={rapat ? "flex min-w-0 items-center gap-0.5" : "inline-flex max-w-full items-center gap-2"}>
      <Tombol
        varian="sekunder"
        className="px-2"
        disabled={disabled || kelipatan <= 0 || kurang < minimum}
        aria-label={`Kurangi ${label}`}
        onClick={() => onChange(kurang)}
      >
        <Minus aria-hidden="true" className="size-4" />
      </Tombol>
      {edit ? (
        <div className={rapat ? "min-w-0 flex-1" : "flex items-center gap-1 whitespace-nowrap"}>
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-label={`${label} dalam ${satuan}`}
            aria-invalid={Boolean(edit.galatId)}
            aria-describedby={edit.galatId}
            disabled={disabled}
            value={draf ?? angka}
            onChange={(event) => {
              setDraf(event.target.value);
              edit.onDraft?.(event.target.value);
            }}
            onBlur={() => {
              if (draf !== null) edit.onCommit(draf);
              setDraf(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") setDraf(null);
            }}
            className={`h-11 min-w-0 rounded-kontrol border border-sekunder px-0.5 text-center font-semibold tabular-nums aria-invalid:border-galat ${rapat ? "w-full" : "w-[5ch]"}`}
          />
          <span aria-hidden="true" className={rapat ? "sr-only" : "text-xs text-sekunder sm:text-sm"}>{satuan}</span>
        </div>
      ) : (
        <output aria-label={label} aria-live="polite" className="text-center tabular-nums">
          {angka} {satuan}
        </output>
      )}
      <Tombol
        varian="sekunder"
        className="px-2"
        disabled={disabled || kelipatan <= 0 || (tambah > maksimum && !onBatasAtas)}
        aria-label={`Tambah ${label}`}
        onClick={() => tambah > maksimum ? onBatasAtas?.() : onChange(tambah)}
      >
        <Plus aria-hidden="true" className="size-4" />
      </Tombol>
    </div>
  );
}
