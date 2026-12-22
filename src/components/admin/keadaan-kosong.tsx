import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function KeadaanKosongAdmin({ ikon: Ikon, judul, pesan, children }: {
  ikon: LucideIcon;
  judul: string;
  pesan?: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-h-40 flex-1 content-center justify-items-center gap-2 rounded-kartu border border-dashed border-brand-300 bg-brand-50 px-4 py-6 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-brand-100 text-brand-700">
        <Ikon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-semibold text-brand-900">{judul}</p>
      {pesan && <p className="text-sm text-sekunder">{pesan}</p>}
      {children}
    </div>
  );
}
