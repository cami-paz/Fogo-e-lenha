import { uid } from "./format";

export function buildLines(cart, menu, combos, notes = {}) {
  const lines = [];
  for (const [key, qty] of Object.entries(cart || {})) {
    if (!qty) continue;
    const t = key[0], id = key.slice(2);
    if (t === "i") {
      const it = menu.find((m) => m.id === id);
      if (!it) continue;
      lines.push({ id: uid(), kind: "item", menuId: id, name: it.name, price: it.price, qty, station: it.station, status: it.station === "caja" ? "delivered" : "queued", note: notes[key] || "" });
    } else {
      const c = combos.find((x) => x.id === id);
      if (!c) continue;
      const grp = uid();
      lines.push({ id: uid(), kind: "combo", grp, menuId: null, name: c.name, price: c.price, qty, station: null, status: "delivered" });
      for (const comp of c.items) {
        const it = menu.find((m) => m.id === comp.menu);
        if (!it) continue;
        lines.push({ id: uid(), kind: "part", menuId: it.id, name: it.name, price: 0, qty: comp.qty * qty, station: it.station, status: it.station === "caja" ? "delivered" : "queued", combo: c.name, grp, note: notes[key] || "" });
      }
    }
  }
  return lines;
}

export const usageOf = (lines, menu) => {
  const u = {};
  for (const l of lines) {
    if (l.kind === "combo" || l.fromSpare) continue; // lo reutilizado ya descontó stock al prepararse
    const it = menu.find((m) => m.id === l.menuId);
    if (!it) continue;
    for (const r of it.recipe) u[r.ing] = (u[r.ing] || 0) + r.qty * l.qty;
  }
  return u;
};

export const deduct = (ings, usage) => ings.map((g) => (usage[g.id] ? { ...g, stock: Math.max(0, +(g.stock - usage[g.id]).toFixed(3)) } : g));

export const restock = (ings, usage) => ings.map((g) => (usage[g.id] ? { ...g, stock: +(g.stock + usage[g.id]).toFixed(3) } : g));

export function canAdd(key, cart, s) {
  if (!invOn(s)) return true; // inventario apagado: el stock no bloquea ventas
  const a = usageOf(buildLines(cart, s.menu, s.combos), s.menu);
  const b = usageOf(buildLines({ ...cart, [key]: (cart[key] || 0) + 1 }, s.menu, s.combos), s.menu);
  return Object.keys(b).every((id) => {
    const g = s.ingredients.find((x) => x.id === id);
    return b[id] - (a[id] || 0) <= 1e-9 || (g && b[id] <= g.stock + 1e-9);
  });
}

export const unitsLeft = (item, ings) => {
  if (!item.recipe.length) return Infinity;
  return Math.min(...item.recipe.map((r) => { const g = ings.find((x) => x.id === r.ing); return g ? Math.floor((g.stock + 1e-9) / r.qty) : 0; }));
};

export const itemCost = (item, ings) => (item ? item.recipe.reduce((sum, r) => { const g = ings.find((x) => x.id === r.ing); return sum + (g ? g.cost * r.qty : 0); }, 0) : 0);

export const orderTotal = (o) => o.lines.reduce((s, l) => s + l.price * l.qty, 0);

export const zoneOf = (s, n) => (s.zones || []).find((z) => z.id === (s.tableZones || {})[n]) || (s.zones || [])[0] || { id: "rest", name: "Restaurante", kitchen: "k1" };
export const kitchenOf = (s, n) => zoneOf(s, n).kitchen;
export const invOn = (s) => !s.settings || !s.settings.modules || s.settings.modules.inventario !== false;
export const mainOf = (s, n) => (s.joins || {})[n] || n;
export const groupOf = (s, main) => [main, ...Object.keys(s.joins || {}).filter((k) => s.joins[k] === main).map(Number)].sort((a, b) => a - b);
export const orderLabel = (o) => (o.source === "caja" ? `Caja #${o.no}` : o.group && o.group.length > 1 ? `Mesas ${o.group.join("+")}` : `Mesa ${o.table}`);

/* ---------- historial de ejemplo (para que los reportes se vean reales) ---------- */

export const CANCEL_REASONS = ["El cliente cambió de idea", "Error al tomar el pedido", "Producto no disponible", "Demora en la preparación", "Otro"];
export const cancelledOf = (o) => o.cancelled || [];

// ---- preparados disponibles (productos cancelados que cocina/bar ya había hecho) ----
export const SPARE_MIN = 20;
const fresh = (x, now) => x.qty > 0 && now - x.at < SPARE_MIN * 60000;
export const spareQty = (s, menuId, station, kitchen, now = Date.now()) => (s.spare || []).filter((x) => fresh(x, now) && x.menuId === menuId && x.station === station && x.kitchen === kitchen).reduce((a, x) => a + x.qty, 0);
// Asigna preparados disponibles a líneas nuevas: esas piezas salen ya "listas". Devuelve { lines, spare }.
export function takeSpare(s, lines, kitchen, now = Date.now()) {
  let spare = (s.spare || []).filter((x) => fresh(x, now));
  const out = [];
  for (const l of lines) {
    if (l.station === "caja" || l.kind === "combo" || !l.menuId) { out.push(l); continue; }
    let need = l.qty, used = 0;
    spare = spare.map((x) => {
      if (need > 0 && x.menuId === l.menuId && x.station === l.station && x.kitchen === kitchen) { const t = Math.min(need, x.qty); need -= t; used += t; return { ...x, qty: x.qty - t }; }
      return x;
    });
    if (used > 0) out.push({ ...l, id: uid(), qty: used, status: "ready", readyAt: now, fromSpare: true });
    if (need > 0) out.push({ ...l, qty: need });
  }
  return { lines: out, spare: spare.filter((x) => x.qty > 0) };
}
