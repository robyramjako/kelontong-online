import "server-only";
import { z } from "zod";

type Operasi = "signUp" | "signInWithPassword" | "lookup" | "sendOobCode" | "update";

class GalatFirebase extends Error {
  constructor(readonly kode: string) {
    super("Firebase Authentication menolak permintaan.");
  }
}

const sesi = z.object({
  idToken: z.string().max(3800),
  localId: z.string().min(1).max(128),
  email: z.email().max(254),
  expiresIn: z.coerce.number().int().positive().max(3600),
});

const pengguna = z.object({
  localId: z.string().min(1).max(128),
  email: z.email().max(254),
  disabled: z.boolean().optional(),
  validSince: z.coerce.number().int().nonnegative().optional(),
});

const klaimToken = z.object({
  aud: z.string(),
  iss: z.string(),
  sub: z.string(),
  auth_time: z.number().int(),
  exp: z.number().int(),
});

export function kodeFirebase(error: unknown) {
  return error instanceof GalatFirebase ? error.kode : undefined;
}

// Baca saat runtime di server agar Next tidak menyisipkan nilai saat build.
function konfigurasi(nama: "NEXT_PUBLIC_FIREBASE_API_KEY" | "NEXT_PUBLIC_FIREBASE_PROJECT_ID") {
  return process.env[nama];
}

async function firebase(operasi: Operasi, data: Record<string, string | boolean>) {
  const kunci = konfigurasi("NEXT_PUBLIC_FIREBASE_API_KEY");
  const proyek = konfigurasi("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  if (!kunci || !proyek) throw new GalatFirebase("KONFIGURASI");

  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const gunakanEmulator = process.env.NODE_ENV === "development"
    && /^demo-[a-z0-9-]+$/.test(proyek)
    && emulator && /^127\.0\.0\.1:\d+$/.test(emulator);
  const asal = gunakanEmulator
    ? "http://" + emulator + "/identitytoolkit.googleapis.com"
    : "https://identitytoolkit.googleapis.com";
  const url = new URL(asal + "/v1/accounts:" + operasi);
  url.searchParams.set("key", kunci);

  let respons: Response;
  try {
    respons = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    throw new GalatFirebase("LAYANAN_TIDAK_TERSEDIA");
  }
  const hasil: unknown = await respons.json().catch(() => null);
  if (!respons.ok) {
    const galat = z.object({ error: z.object({ message: z.string() }) }).safeParse(hasil);
    throw new GalatFirebase(galat.success ? galat.data.error.message.split(" ")[0] : "LAYANAN_TIDAK_TERSEDIA");
  }
  return hasil;
}

export async function autentikasiFirebase(operasi: "signUp" | "signInWithPassword", email: string, password: string) {
  return sesi.parse(await firebase(operasi, { email, password, returnSecureToken: true }));
}

export async function verifikasiFirebase(idToken: string) {
  if (idToken.length > 3800 || !/^[\w-]+\.[\w-]+\.[\w-]*$/.test(idToken)) return null;
  try {
    // Firebase memvalidasi token sebelum klaimnya dipakai sebagai identitas.
    const hasil = z.object({ users: z.tuple([pengguna]) }).parse(await firebase("lookup", { idToken }));
    const akun = hasil.users[0];
    const klaim = klaimToken.parse(JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString()));
    const proyek = konfigurasi("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
    const sekarang = Math.floor(Date.now() / 1000);
    if (akun.disabled || klaim.sub !== akun.localId || klaim.aud !== proyek
      || klaim.iss !== "https://securetoken.google.com/" + proyek || klaim.exp <= sekarang
      || klaim.auth_time < (akun.validSince ?? 0)) return null;

    return { uid: akun.localId, email: akun.email.toLowerCase() };
  } catch (error) {
    if (["INVALID_ID_TOKEN", "INVALID_ARGUMENT", "TOKEN_EXPIRED", "USER_NOT_FOUND", "USER_DISABLED"]
      .includes(kodeFirebase(error) ?? "") || error instanceof z.ZodError || error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function kirimEmailResetFirebase(email: string) {
  await firebase("sendOobCode", { email, requestType: "PASSWORD_RESET" });
}

export async function perbaruiSandiFirebase(idToken: string, password: string) {
  await firebase("update", { idToken, password, returnSecureToken: false });
}
