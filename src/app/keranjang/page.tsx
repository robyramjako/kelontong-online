import type { Metadata } from "next";
import { Keranjang } from "@/components/keranjang/keranjang";
import "../katalog.css";
import "./keranjang.css";

export const metadata: Metadata = {
  title: "Keranjang | Kelontong Online",
  robots: { index: false, follow: true },
};

export default function HalamanKeranjang() {
  return <Keranjang />;
}
