// Utilidades de enlaces por mesa y Web NFC.
export const defaultBase = () => (typeof window === "undefined" ? "" : window.location.href.split("#")[0]);

export function normalizeBase(b) {
  let x = (b || "").trim().split("#")[0];
  if (!x) return "";
  if (!/^https?:\/\//i.test(x) && !/^file:/i.test(x)) x = "https://" + x;
  if (!/\.html?$/i.test(x) && !x.endsWith("/")) x += "/";
  return x;
}
export const tableUrl = (base, n) => `${normalizeBase(base)}#/mesa/${n}`;
export const isLocalBase = (b) => /^(file:|https?:\/\/(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0))/i.test(normalizeBase(b));

export const nfcSupported = () => typeof window !== "undefined" && "NDEFReader" in window;
export async function writeTag(url) {
  const r = new window.NDEFReader();
  await r.write({ records: [{ recordType: "url", data: url }] });
}
// Acepta solo rutas internas para volver después del login
export const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);
