"use server";

import { AuthError } from "next-auth";
import { signIn, signOut, wajibSesiAdmin } from "@/server/sesi-admin";

export async function masukAdmin(_sebelumnya: string, form: FormData) {
  const email = form.get("email");
  const sandi = form.get("sandi");
  const galat = "Email atau kata sandi salah.";
  if (typeof email !== "string" || typeof sandi !== "string") return galat;

  try {
    await signIn("credentials", { email, sandi, redirectTo: "/admin" });
  } catch (error) {
    if (error instanceof AuthError) return galat;
    throw error;
  }
  return galat;
}

export async function keluarAdmin() {
  await wajibSesiAdmin();
  await signOut({ redirectTo: "/admin/login" });
}
