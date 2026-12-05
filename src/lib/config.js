// Conexión a la nube. Se lee de config.json (junto a index.html) al abrir la app, así se puede cambiar sin recompilar.
//   { "backend": "php",      "url": "https://tudominio.cl/api/kv.php", "key": "la-clave" }   (Hostinger)
//   { "backend": "supabase", "url": "https://xxxx.supabase.co",       "key": "anon-key" }   (Supabase)
// Sin config.json (o con backend vacío) la app funciona solo en el aparato.
export const CLOUD = {
  backend: import.meta.env.VITE_SUPABASE_KEY ? "supabase" : "",
  url: import.meta.env.VITE_SUPABASE_URL || "",
  key: import.meta.env.VITE_SUPABASE_KEY || "",
};
const CK = "cf-config";
export const cloudOn = () => !!(CLOUD.backend && CLOUD.url && CLOUD.key);

export async function loadCloudConfig() {
  let cfg = null;
  try {
    const r = await fetch("config.json?_=" + Date.now(), { cache: "no-store" });
    if (r.ok) cfg = await r.json();
  } catch (e) { /* sin red o sin archivo */ }
  try {
    if (cfg) window.localStorage.setItem(CK, JSON.stringify(cfg)); // se recuerda para abrir sin internet
    else cfg = JSON.parse(window.localStorage.getItem(CK) || "null");
  } catch (e) { /* almacenamiento bloqueado */ }
  if (cfg && typeof cfg === "object" && cfg.backend) Object.assign(CLOUD, { backend: String(cfg.backend), url: String(cfg.url || ""), key: String(cfg.key || "") });
  return cloudOn();
}
