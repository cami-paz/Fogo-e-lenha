// Sincronización con Supabase (tabla `kv`) usando solo fetch.
// Cada pedido es una fila "o:<id>"; el resto de datos compartidos, una fila "c:<nombre>".
// Carritos y notas en borrador quedan locales en cada aparato.
export const SHARED = ["spare", "ingredients", "menu", "combos", "joins", "expenses", "users", "roles", "tables", "zones", "kitchens", "tableZones", "settings"];

// JSON con llaves ordenadas: el mismo dato da siempre el mismo texto (evita rebotes entre aparatos)
const stable = (v) => {
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
  return JSON.stringify(v) ?? "null";
};
const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return h.toString(36) + str.length.toString(36); };
const cache = new WeakMap();
const hashOf = (obj) => { let h = cache.get(obj); if (!h) { h = hash(stable(obj)); cache.set(obj, h); } return h; };

export const hashValue = (v) => (v && typeof v === "object" ? hashOf(v) : hash(stable(v)));

// estado → { clave: {hash, value} }
export function toRows(s) {
  const rows = {};
  for (const o of s.orders) rows["o:" + o.id] = { hash: hashOf(o), value: o };
  for (const k of SHARED) if (s[k] !== undefined) rows["c:" + k] = { hash: hashValue(s[k]), value: s[k] };
  return rows;
}

const RANK = { queued: 0, preparing: 1, ready: 2, delivered: 3 };
const mergeOrder = (local, remote) => {
  if (!local) return remote;
  // lo cancelado en cualquier aparato queda cancelado (unión, orden estable)
  const canc = new Map();
  for (const c of [...(remote.cancelled || []), ...(local.cancelled || [])]) { const e = canc.get(c.id); canc.set(c.id, e && e.ack && !c.ack ? e : c); } // la respuesta de cocina (ack) no se pierde
  const cancelled = [...canc.values()].sort((a, b) => (a.cancelledAt || 0) - (b.cancelledAt || 0) || (a.id < b.id ? -1 : 1));
  const byId = new Map(local.lines.map((l) => [l.id, l]));
  const lines = remote.lines.filter((r) => !canc.has(r.id)).map((r) => {
    const l = byId.get(r.id); byId.delete(r.id);
    if (!l) return r;
    const w = (RANK[l.status] ?? 0) > (RANK[r.status] ?? 0) ? l : r;
    return { ...w, nudgeAt: Math.max(l.nudgeAt || 0, r.nudgeAt || 0) || undefined };
  });
  for (const [id, l] of byId) if (canc.has(id)) byId.delete(id); // línea local que otro aparato canceló
  const out = { ...remote, lines: [...lines, ...byId.values()] }; // líneas solo locales se conservan
  if (cancelled.length) out.cancelled = cancelled;
  if (local.status === "cancelled" && remote.status === "open") Object.assign(out, { status: "cancelled", cancelledAt: local.cancelledAt, cancelReason: local.cancelReason, billRequested: false, lines: [] });
  return out;
};

// aplica filas remotas al estado
export function applyRows(s, rows) {
  const out = { ...s };
  let orders = new Map(s.orders.map((o) => [o.id, o]));
  let ordersChanged = false;
  for (const { key, value } of rows) {
    if (key.startsWith("o:")) {
      const id = key.slice(2); ordersChanged = true;
      if (value && value._del) orders.delete(id); else orders.set(id, mergeOrder(orders.get(id), value));
    } else if (key.startsWith("c:")) out[key.slice(2)] = value;
  }
  if (ordersChanged) {
    out.orders = [...orders.values()].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || (a.no || 0) - (b.no || 0));
    out.nextNo = Math.max(s.nextNo || 1, ...out.orders.map((o) => (o.no || 0) + 1));
  }
  return out;
}

