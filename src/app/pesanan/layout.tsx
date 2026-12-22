import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import "../katalog.css";

export const metadata: Metadata = {
  title: "Pesanan | Kelontong Online",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function LayoutPesanan({ children }: { children: ReactNode }) {
  return <BingkaiToko halaman="pesanan">{children}</BingkaiToko>;
}
