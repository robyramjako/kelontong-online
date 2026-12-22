import type { ReactNode } from "react";
import { NavigasiAdmin } from "@/components/admin/navigasi-admin";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export default async function PanelAdminLayout({ children }: { children: ReactNode }) {
  await wajibSesiAdmin();
  return (
    <div className="relative min-h-dvh w-full lg:grid lg:grid-cols-[clamp(13.5rem,14vw,16rem)_minmax(0,1fr)]">
      <a href="#konten-admin" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded-kontrol focus:bg-permukaan focus:px-3 focus:py-2">Langsung ke konten</a>
      <NavigasiAdmin />
      <main id="konten-admin" tabIndex={-1} className="flex min-w-0 flex-col px-(--sela-bingkai) pt-(--jarak-bagian) pb-(--jarak-bagian)">
        {children}
      </main>
    </div>
  );
}
