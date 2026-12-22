import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormLogin } from "@/components/admin/form-login";
import { Kartu } from "@/components/ui/dasar";
import { punyaSesiAdmin } from "@/server/sesi-admin";

export const metadata: Metadata = { title: "Masuk admin" };

export default async function LoginAdminPage() {
  if (await punyaSesiAdmin()) redirect("/admin");
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center gap-5 px-4 py-8">
      <div className="flex items-center gap-3 font-bold text-brand-900">
        <ShoppingBag aria-hidden="true" className="size-8 rounded-kontrol bg-krem p-1.5 text-teks-madu" />
        Kelontong Online
      </div>
      <Kartu className="p-5 sm:p-7">
        <h1 className="mb-5 font-bold text-brand-900 md:text-3xl">Masuk admin</h1>
        <FormLogin />
      </Kartu>
      <Link href="/" className="w-fit py-2 font-semibold text-brand-700 underline underline-offset-4">Kembali ke toko</Link>
    </main>
  );
}
