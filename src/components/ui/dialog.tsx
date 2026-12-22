"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

type DialogProps = {
  pemicu: ReactElement;
  judul: string;
  deskripsi: string;
  children: ReactNode;
  terbuka?: boolean;
  onTerbuka?: (nilai: boolean) => void;
};

export function Dialog({ pemicu, judul, deskripsi, children, terbuka, onTerbuka }: DialogProps) {
  return (
    <RadixDialog.Root open={terbuka} onOpenChange={onTerbuka}>
      <RadixDialog.Trigger asChild>{pemicu}</RadixDialog.Trigger>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-utama/50" />
        <RadixDialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-dialog bg-permukaan p-5 shadow-kartu">
          <RadixDialog.Title asChild><h2 className="pr-12">{judul}</h2></RadixDialog.Title>
          <RadixDialog.Description className="mb-4 text-sekunder">{deskripsi}</RadixDialog.Description>
          <RadixDialog.Close
            aria-label="Tutup dialog"
            className="absolute right-2 top-2 grid size-11 cursor-pointer place-items-center rounded-kontrol hover:bg-brand-50 active:bg-brand-100"
          >
            <X aria-hidden="true" className="size-5" />
          </RadixDialog.Close>
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
