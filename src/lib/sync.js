// Sincronización con Supabase (tabla `kv`) usando solo fetch.
import { CLOUD } from "./config";
export { toRows, applyRows, hashValue, SHARED } from "./syncmerge";

export { cloudOn, loadCloudConfig } from "./config";

const base = () => CLOUD.url.replace(/\/$/, "");
const fail = async (r) => { let m = ""; try { m = (await r.json()).message || ""; } catch (e) { /* sin cuerpo */ } throw new Error(`${r.status} ${m}`.trim()); };
const php = () => CLOUD.backend === "php";
const hdr = () => (php() ? { "X-Api-Key": CLOUD.key } : { apikey: CLOUD.key });
const call = (url, opt = {}) => fetch(url, { ...opt, headers: { "Content-Type": "application/json", ...hdr(), ...(opt.headers || {}) } });

export async function fetchRows(since) {
  const all = [];
  for (let off = 0; ; off += 1000) {
    const url = php()
      ? `${base()}?limit=1000&offset=${off}` + (since ? `&since=${encodeURIComponent(since)}` : "")
      : `${base()}/rest/v1/kv?select=key,value,updated_at&order=updated_at.asc,key.asc&limit=1000&offset=${off}` + (since ? `&updated_at=gt.${encodeURIComponent(since)}` : "");
    const r = await call(url); if (!r.ok) await fail(r);
    const part = await r.json(); all.push(...part);
    if (part.length < 1000) break;
  }
  return all;
}

export async function pushRows(rows) { // rows: [{key,value}]
  for (let i = 0; i < rows.length; i += 200) {
    const url = php() ? base() : `${base()}/rest/v1/kv?on_conflict=key`;
    const r = await call(url, { method: "POST", headers: php() ? {} : { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 200)) });
    if (!r.ok) await fail(r);
  }
}
