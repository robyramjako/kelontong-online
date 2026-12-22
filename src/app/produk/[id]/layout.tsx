import type { ReactNode } from "react";
import { BingkaiToko } from "@/components/toko/bingkai-toko";
import "../../katalog.css";

export default function LayoutDetailProduk({ children }: { children: ReactNode }) {
  return <BingkaiToko halaman="produk">{children}</BingkaiToko>;
}
