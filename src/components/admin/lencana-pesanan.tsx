import { LencanaStatus } from "@/components/ui/dasar";
import { labelStatus, type StatusPesanan } from "@/lib/pesanan";

export function LencanaPesanan({ status }: { status: StatusPesanan }) {
  const jenis = status === "dibatalkan" ? "galat" : status === "menunggu_pembayaran" ? "peringatan" : "sukses";
  return <LencanaStatus jenis={jenis}>{labelStatus[status]}</LencanaStatus>;
}
