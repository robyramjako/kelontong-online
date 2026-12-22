import assert from "node:assert/strict";
import test from "node:test";
import config from "../next.config";
import { bolehMutasiDariAsal } from "../src/server/asal-permintaan";
import { bacaJson } from "../src/server/baca-json";
import { bacaBuktiTransfer } from "../src/server/validasi-bukti-transfer";
import { kodeFirebase, verifikasiFirebase } from "../src/server/firebase-pembeli";

const asal = "https://toko.example";
const json = { "Content-Type": "application/json" };

test("header melindungi tautan privat dan tidak membuka CORS", async () => {
  const aturan = await config.headers?.();
  const umum = aturan?.find((item) => item.source === "/:path*");
  const h = new Headers();
  for (const { key, value } of umum?.headers ?? []) h.set(key, value);
  assert.equal(h.get("Referrer-Policy"), "no-referrer");
  assert.equal(h.get("X-Frame-Options"), "DENY");
  assert.equal(h.get("X-Content-Type-Options"), "nosniff");
  assert.equal(h.get("Access-Control-Allow-Origin"), null);
});

test("mutasi hanya menerima origin yang sesuai", () => {
  for (const origin of [asal, "https://lain.example", "http://toko.example", "null"]) {
    assert.equal(bolehMutasiDariAsal(new Request(asal, { method: "POST", headers: { origin } })), origin === asal);
  }
  assert.equal(bolehMutasiDariAsal(new Request(asal, { method: "POST", headers: { "sec-fetch-site": "cross-site" } })), false);
});

test("JSON dibatasi meski ukuran tidak dideklarasikan", async () => {
  const kirim = (body: string, headers?: HeadersInit) => bacaJson(new Request(asal, { method: "POST", body, headers }));
  assert.deepEqual(await kirim("{}", json), {});
  assert.equal(await kirim("{}"), null);
  assert.equal(await kirim("{", json), null);
  assert.equal(await kirim(JSON.stringify("x".repeat(256 * 1024)), json), null);
});

test("berkas yang tidak cocok dan berkas terlalu besar ditolak", async () => {
  for (const [ukuran, status] of [[12, 422], [2 * 1024 * 1024 + 1, 413]]) {
    const body = new FormData();
    body.set("bukti", new Blob([new Uint8Array(ukuran)], { type: "image/png" }), "bukti.png");
    const hasil = await bacaBuktiTransfer(new Request(asal, { method: "POST", body }));
    assert("status" in hasil);
    assert.equal(hasil.status, status);
  }
});

test("gangguan Firebase tidak menghasilkan identitas pembeli", async (t) => {
  const env = process.env;
  t.after(() => { process.env = env; });
  process.env = {
    ...env,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-lokal",
    NEXT_PUBLIC_FIREBASE_API_KEY: crypto.randomUUID(),
  };
  const fetchUji = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  assert.equal(await verifikasiFirebase("tidak-valid"), null);
  await assert.rejects(verifikasiFirebase("simulasi.lokal.uji"), (e) => kodeFirebase(e) === "LAYANAN_TIDAK_TERSEDIA");
  assert.equal(fetchUji.mock.callCount(), 1);
});
