import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kelontong Online",
  description: "Belanja kebutuhan harian dari warung sekitar, diantar atau ambil di toko.",
};

export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Nonce CSP harus baru pada setiap render dokumen.
  await connection();
  return (
    <html lang="id" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
