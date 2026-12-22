"use client";

import { useActionState, useState } from "react";
import { masukAdmin } from "@/app/admin/aksi";
import { Input, Tombol } from "@/components/ui/dasar";

export function FormLogin() {
  const [galat, kirim, menunggu] = useActionState(masukAdmin, "");
  const [email, setEmail] = useState("");
  const referensiGalat = galat ? "galat-login" : undefined;
  return (
    <form action={kirim} className="grid gap-4">
      <Input id="email-admin" name="email" label="Email admin" type="email" autoComplete="username" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)}
        aria-invalid={!!galat} aria-describedby={referensiGalat} required />
      <Input id="sandi-admin" name="sandi" label="Kata sandi" type="password" autoComplete="current-password" maxLength={128} aria-invalid={!!galat} aria-describedby={referensiGalat} required />
      {galat && <p id="galat-login" role="alert" className="text-sm font-semibold text-galat">{galat}</p>}
      <Tombol type="submit" memuat={menunggu}>{menunggu ? "Sedang masuk…" : "Masuk"}</Tombol>
    </form>
  );
}
