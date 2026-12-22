import "server-only";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { BATAS_BUKTI, jenisBuktiValid, pesanBuktiTerlaluBesar, pesanFormatBukti, type JenisBuktiTransfer } from "@/lib/pesanan";

export type BuktiTransferValid = { mime: JenisBuktiTransfer; data: Buffer };
type HasilBukti = { bukti: BuktiTransferValid } | { status: 413 | 422; pesan: string };

const batasMultipart = BATAS_BUKTI + 64 * 1024;
const terlaluBesar = { status: 413, pesan: pesanBuktiTerlaluBesar } as const;
const berkasTidakValid = { status: 422, pesan: pesanFormatBukti } as const;
const tandaPng = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const tandaJpeg = Buffer.from([255, 216, 255]);

async function periksaIsi(data: Buffer): Promise<JenisBuktiTransfer | undefined> {
  if (/^%PDF-[12]\.\d(?:\r\n|\n|\r)/.test(data.subarray(0, 12).toString("ascii"))) {
    if (!/%%EOF[\x00\x09\x0a\x0c\x0d\x20]*$/.test(data.subarray(-1024).toString("latin1"))) return;
    const pdf = await PDFDocument.load(data, { throwOnInvalidObject: true, updateMetadata: false });
    if (pdf.getPageCount() > 0) return "application/pdf";
    return;
  }

  const format = data.subarray(0, tandaPng.length).equals(tandaPng) ? "png"
    : data.subarray(0, tandaJpeg.length).equals(tandaJpeg) ? "jpeg" : null;
  if (!format) return;
  // Batasi piksel terurai, selain ukuran berkas yang diunggah.
  const gambar = sharp(data, { failOn: "warning", limitInputPixels: 16_000_000 });
  if ((await gambar.metadata()).format !== format) return;
  await gambar.stats();
  return format === "png" ? "image/png" : "image/jpeg";
}

export async function bacaBuktiTransfer(request: Request): Promise<HasilBukti> {
  if (Number(request.headers.get("content-length")) > batasMultipart) return terlaluBesar;
  if (!request.body) return berkasTidakValid;
  const reader = request.body.getReader();
  try {
    let ukuran = 0;
    const potongan: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      ukuran += value.byteLength;
      if (ukuran > batasMultipart) {
        await reader.cancel().catch(() => undefined);
        return terlaluBesar;
      }
      potongan.push(value);
    }

    const multipart = Uint8Array.from(Buffer.concat(potongan, ukuran));
    const contentType = request.headers.get("content-type") ?? "";
    const form = await new Response(multipart, { headers: { "Content-Type": contentType } }).formData();
    const pilihan = form.getAll("bukti");
    const berkas = pilihan[0];
    if (pilihan.length !== 1 || !(berkas instanceof File) || !berkas.size) return berkasTidakValid;
    if (berkas.size > BATAS_BUKTI) return terlaluBesar;

    const data = Buffer.from(await berkas.arrayBuffer());
    const mime = await periksaIsi(data);
    if (!mime || (berkas.type && berkas.type !== "application/octet-stream" &&
      (!jenisBuktiValid(berkas.type) || berkas.type !== mime))) return berkasTidakValid;
    return { bukti: { mime, data } };
  } catch {
    return berkasTidakValid;
  } finally {
    reader.releaseLock();
  }
}
