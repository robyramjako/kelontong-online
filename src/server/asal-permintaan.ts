import "server-only";

export function bolehMutasiDariAsal(request: Request) {
  const situs = request.headers.get("sec-fetch-site");
  if (situs === "cross-site" || situs === "same-site") return false;
  const asal = request.headers.get("origin");
  if (!asal) return situs === null || situs === "same-origin";
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const protokol = process.env.VERCEL === "1" ? "https:"
    : process.env.KELONTONG_TRUSTED_PROXY === "1" && request.headers.get("x-forwarded-proto") === "https"
      ? "https:" : url.protocol;
  return asal === `${protokol}//${host}`;
}
