// Sincronización con Supabase (tabla `kv`) usando solo fetch.
import { CLOUD } from "./config";
export { toRows, applyRows, hashValue, SHARED } from "./syncmerge";

export const cloudOn = !!(CLOUD.url && CLOUD.key);

const H = () => ({ apikey: CLOUD.key, "Content-Type": "application/json" });
const api = (path, opt = {}) => fetch(CLOUD.url.replace(/\/$/, "") + "/rest/v1/" + path, { ...opt, headers: { ...H(), ...(opt.headers || {}) } });
const fail = async (r) => { let m = ""; try { m = (await r.json()).message || ""; } catch (e) { /* sin cuerpo */ } throw new Error(`${r.status} ${m}`.trim()); };

export async function fetchRows(since) {
  const all = [];
  for (let off = 0; ; off += 1000) {
    const q = `kv?select=key,value,updated_at&order=updated_at.asc,key.asc&limit=1000&offset=${off}` + (since ? `&updated_at=gt.${encodeURIComponent(since)}` : "");
    const r = await api(q); if (!r.ok) await fail(r);
    const part = await r.json(); all.push(...part);
    if (part.length < 1000) break;
  }
  return all;
}

export async function pushRows(rows) { // rows: [{key,value}]
  for (let i = 0; i < rows.length; i += 200) {
    const r = await api("kv?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows.slice(i, i + 200)) });
    if (!r.ok) await fail(r);
  }
}
