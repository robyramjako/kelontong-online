import { notFound } from "next/navigation";
import { wajibSesiAdmin } from "@/server/sesi-admin";

export default async function AdminBelumTersedia() {
  await wajibSesiAdmin();
  notFound();
}
