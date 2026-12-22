import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../katalog.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "same-origin",
};

export default function LayoutAkunPembeli({ children }: { children: ReactNode }) {
  return children;
}
