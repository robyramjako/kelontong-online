import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import type { ComponentPropsWithRef, ComponentPropsWithoutRef } from "react";

type TombolProps = ComponentPropsWithRef<"button"> & {
  varian?: "utama" | "sekunder";
  memuat?: boolean;
};

const gayaTombol = {
  utama: "border-brand-600 bg-brand-600 text-white enabled:hover:border-brand-700 enabled:hover:bg-brand-700 enabled:active:bg-brand-800",
  sekunder: "border-brand-700 bg-permukaan text-brand-700 enabled:hover:bg-brand-50 enabled:active:bg-brand-100",
};

export function Tombol({
  varian = "utama",
  memuat = false,
  disabled,
  type = "button",
  className = "",
  children,
  ...props
}: TombolProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || memuat}
      aria-busy={memuat || undefined}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-kontrol border px-4 py-2 font-semibold enabled:cursor-pointer disabled:cursor-not-allowed disabled:border-garis disabled:bg-latar disabled:text-sekunder ${gayaTombol[varian]} ${className}`}
    >
      {memuat && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
      {children}
    </button>
  );
}

type InputProps = ComponentPropsWithoutRef<"input"> & {
  id: string;
  label: string;
  galat?: string;
};

export function Input({ id, label, galat, className = "", ...props }: InputProps) {
  const deskripsi = [props["aria-describedby"], galat && `${id}-galat`].filter(Boolean).join(" ");

  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input
        {...props}
        id={id}
        aria-invalid={galat ? true : props["aria-invalid"]}
        aria-describedby={deskripsi || undefined}
        className={`min-h-11 w-full min-w-0 rounded-kontrol border bg-permukaan px-3 py-2 aria-invalid:border-galat disabled:text-sekunder disabled:bg-latar ${galat ? "border-galat" : "border-sekunder"} ${className}`}
      />
      {galat && <LencanaStatus id={`${id}-galat`} jenis="galat">{galat}</LencanaStatus>}
    </div>
  );
}

export function Kartu({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div {...props} className={`rounded-kartu border border-garis bg-permukaan p-4 shadow-kartu ${className}`} />
  );
}

const tampilanStatus = {
  info: { Ikon: Info, warna: "bg-latar text-sekunder" },
  sukses: { Ikon: CircleCheck, warna: "bg-brand-50 text-brand-700" },
  peringatan: { Ikon: TriangleAlert, warna: "bg-latar-peringatan text-peringatan" },
  galat: { Ikon: CircleAlert, warna: "bg-latar-galat text-galat" },
};

export function LencanaStatus({
  jenis,
  className = "",
  children,
  ...props
}: ComponentPropsWithoutRef<"span"> & { jenis: keyof typeof tampilanStatus }) {
  const { Ikon, warna } = tampilanStatus[jenis];
  return (
    <span {...props} className={`inline-flex w-fit items-start gap-2 rounded-kontrol px-2 py-1 text-sm font-semibold ${warna} ${className}`}>
      <Ikon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </span>
  );
}
