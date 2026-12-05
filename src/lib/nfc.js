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
// Número de mesa dentro de un tag: la URL ".../#/mesa/7" o solo "7"
export const parseTableNumber = (t) => { const m = /#\/mesa\/(\d+)/.exec(t || "") || /^\s*(\d{1,3})\s*$/.exec(t || ""); return m ? Number(m[1]) : null; };
// Lee tags en continuo hasta que se aborta; llama onTable(n) por cada tag de mesa y onUnknown() si no se reconoce
export async function scanTables({ onTable, onUnknown, signal }) {
  const r = new window.NDEFReader();
  await r.scan({ signal });
  r.onreading = (ev) => {
    let n = null;
    for (const rec of ev.message.records) {
      try { n = parseTableNumber(new TextDecoder(rec.encoding || "utf-8").decode(rec.data)); } catch (e) { /* registro ilegible */ }
      if (n) break;
    }
    if (n) onTable(n); else if (onUnknown) onUnknown();
  };
  r.onreadingerror = () => { if (onUnknown) onUnknown(); };
}
// Acepta solo rutas internas para volver después del login
export const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);
