
export const uid = () => Math.random().toString(36).slice(2, 9);

export const cx = (...a) => a.filter(Boolean).join(" ");

export const money = (n) => "$" + Math.round(n || 0).toLocaleString("es-CL");

export const DAY = 86400000;

export const pad = (n) => String(n).padStart(2, "0");

export const startOfDay = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const dateStr = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

export const minsSince = (ts) => Math.floor((Date.now() - ts) / 60000);

export const ago = (ts) => { const m = minsSince(ts); return m < 1 ? "ahora" : `${m} min`; };

export const num = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString("es-CL");

/* ---------- roles y permisos ---------- */

export const fmtDate = (ts) => {
  if (!ts) return "Nunca";
  const x = new Date(ts);
  return `${pad(x.getDate())}/${pad(x.getMonth() + 1)} ${pad(x.getHours())}:${pad(x.getMinutes())}`;
};
