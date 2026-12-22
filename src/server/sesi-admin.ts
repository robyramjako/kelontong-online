import "server-only";
import { randomBytes } from "node:crypto";
import { bukaDatabase } from "./neon";
import { compare, hash, truncates } from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { batasi, sumberPermintaan } from "./batas-laju";
import { adminUsers } from "@/db/schema";

let hashTiruan: Promise<string> | undefined;

export const { auth, handlers, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  pages: { signIn: "/admin/login", error: "/admin/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        sandi: { label: "Kata sandi", type: "password" },
      },
      async authorize(kredensial, request) {
        const email = typeof kredensial.email === "string" ? kredensial.email.trim().toLowerCase() : "";
        const sandi = typeof kredensial.sandi === "string" ? kredensial.sandi : "";
        if (!email || email.length > 254) return null;

        try {
          if (!await batasi("admin:ip:" + sumberPermintaan(request.headers), 30, 60_000)) return null;
          const db = bukaDatabase();
          const [[admin], cadangan] = await Promise.all([
            db.select({ id: adminUsers.id, hash: adminUsers.passwordHash })
              .from(adminUsers).where(eq(adminUsers.email, email)).limit(1),
            hashTiruan ??= hash(randomBytes(32).toString("base64url"), 12),
          ]);
          const sandiValid = Boolean(sandi) && !truncates(sandi);
          const cocok = await compare(sandiValid ? sandi : "", admin?.hash ?? cadangan);
          if (!admin) return null;

          // PostgreSQL mengevaluasi kondisi ini saat menulis baris, termasuk untuk login serentak.
          const bisaMasuk = and(
            eq(adminUsers.id, admin.id),
            eq(adminUsers.passwordHash, admin.hash),
            sql`(${adminUsers.lockedUntil} is null or ${adminUsers.lockedUntil} <= now())`,
          );

          if (sandiValid && cocok) {
            const [sesi] = await db.update(adminUsers)
              .set({ failedAttempts: 0, lockedUntil: null })
              .where(bisaMasuk).returning({ id: adminUsers.id });
            return sesi ?? null;
          }

          const jumlahGagal = sql`case
            when ${adminUsers.lockedUntil} is null then ${adminUsers.failedAttempts} + 1
            else 1
          end`;
          await db.update(adminUsers).set({
            failedAttempts: jumlahGagal,
            lockedUntil: sql`case when (${jumlahGagal}) >= 5 then now() + interval '15 minutes' else null end`,
          }).where(bisaMasuk);
          return null;
        } catch {
          console.error("Pemeriksaan kredensial admin gagal.");
          return null;
        }
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

export async function punyaSesiAdmin() {
  return Boolean((await auth())?.user?.id);
}

export async function wajibSesiAdmin() {
  if (!await punyaSesiAdmin()) redirect("/admin/login");
}
