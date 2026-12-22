import { ambilPembeli } from "@/server/akun-pembeli";
import { notFound } from "next/navigation";
import { StatusPesananView } from "@/components/pesanan/status-pesanan";
import { dataHalamanStatus } from "@/server/penyimpanan-pesanan";
import { bacaPengaturanCheckout } from "@/server/pengaturan-toko";

export const dynamic = "force-dynamic";

export default async function HalamanStatus({ params }: PageProps<"/pesanan/[token]">) {
  const { token } = await params;
  const data = await dataHalamanStatus(token, (await ambilPembeli())?.firebaseUid);
  if (!data) notFound();
  const { pengantaran, rekening } = data.pengaturan
    ? { pengantaran: data.pengaturan, rekening: data.pengaturan.rekening }
    : await bacaPengaturanCheckout();
  const alamatToko = data.awal.type === "ambil"
    ? pengantaran.alamatToko ?? (data.pengaturan ? (await bacaPengaturanCheckout().catch(() => null))?.pengantaran.alamatToko : null)
    : undefined;
  return <StatusPesananView awal={data.awal} jamBuka={pengantaran.jamBuka} jamTutup={pengantaran.jamTutup} alamatToko={alamatToko}
    rekening={data.awal.paymentMethod === "transfer_manual" ? rekening : undefined} />;
}
