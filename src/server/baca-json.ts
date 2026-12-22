import "server-only";

// Batasi juga kiriman streaming yang tidak menyertakan Content-Length.
export async function bacaJson(request: Request) {
  const maks = 256 * 1024;
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
    || !request.body || Number(request.headers.get("content-length")) > maks) return null;
  const reader = request.body.getReader();
  const bagian: Uint8Array[] = [];
  try {
    let ukuran = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      ukuran += value.byteLength;
      if (ukuran > maks) {
        await reader.cancel();
        return null;
      }
      bagian.push(value);
    }
    return JSON.parse(Buffer.concat(bagian).toString("utf8")) as unknown;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
