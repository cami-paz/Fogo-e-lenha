import { uid, DAY, startOfDay, dateStr } from "./format";
import { SEED_ROLES, SEED_USERS, PAY, DEFAULT_TABLES, DEFAULT_ZONES, DEFAULT_KITCHENS, DEFAULT_TABLE_ZONES, DEFAULT_BUFFET } from "./constants";
import { buildLines } from "./logic";

export const ING = [
  ["i_pan", "Pan de hamburguesa", "un", 80, 20, 350],
  ["i_carne", "Carne 150 g", "un", 70, 20, 1200],
  ["i_queso", "Queso laminado", "un", 120, 30, 150],
  ["i_papas", "Papas", "kg", 40, 10, 1100],
  ["i_aceite", "Aceite", "lt", 20, 5, 2200],
  ["i_limon", "Limón", "un", 100, 30, 120],
  ["i_fruta", "Fruta para jugo", "kg", 18, 6, 1800],
  ["i_cerveza", "Cerveza artesanal", "un", 96, 24, 1300],
  ["i_helado", "Helado", "lt", 12, 4, 3800],
  ["i_galleta", "Galleta", "un", 60, 20, 300],
  ["i_salmon", "Filete de salmón", "un", 25, 8, 4800],
  ["i_arroz", "Arroz", "kg", 15, 5, 1500],
  ["i_lomo", "Lomo", "un", 30, 10, 3200],
  ["i_huevo", "Huevos", "un", 90, 30, 160],
  ["i_empanada", "Empanada de pino", "un", 60, 20, 650],
  ["i_gaseosa", "Gaseosa lata", "un", 72, 24, 500],
  ["i_agua", "Agua mineral", "un", 48, 12, 400],
  ["i_choco", "Chocolate", "kg", 6, 2, 6500],
].map(([id, name, unit, stock, min, cost]) => ({ id, name, unit, stock, min, cost }));

export const M = (id, name, category, price, channels, station, recipe, active = true) => ({
  id, name, category, price, channels, station, active, recipe: recipe.map(([ing, qty]) => ({ ing, qty })),
});

export const MENU = [
  M("m_jugo", "Jugo natural", "Bebidas", 2500, ["mesa"], "bar", [["i_fruta", 0.25]]),
  M("m_limonada", "Limonada menta", "Bebidas", 2800, ["mesa"], "bar", [["i_limon", 3]]),
  M("m_cerveza", "Cerveza artesanal", "Bebidas", 3500, ["mesa"], "bar", [["i_cerveza", 1]]),
  M("m_agua", "Agua mineral", "Bebidas", 1800, ["mesa"], "bar", [["i_agua", 1]]),
  M("m_empanada", "Empanada de pino", "Entradas", 2200, ["mesa"], "cocina", [["i_empanada", 1]]),
  M("m_papas", "Papas fritas", "Entradas", 3200, ["mesa"], "cocina", [["i_papas", 0.25], ["i_aceite", 0.05]]),
  M("m_ceviche", "Ceviche", "Entradas", 7500, ["mesa"], "cocina", [], false),
  M("m_lomo", "Lomo a lo pobre", "Fondos", 9900, ["mesa"], "cocina", [["i_lomo", 1], ["i_papas", 0.3], ["i_huevo", 2], ["i_aceite", 0.05]]),
  M("m_salmon", "Salmón grillado", "Fondos", 10500, ["mesa"], "cocina", [["i_salmon", 1], ["i_arroz", 0.15]]),
  M("m_burger", "Hamburguesa clásica", "Fondos", 7900, ["mesa"], "cocina", [["i_pan", 1], ["i_carne", 1], ["i_queso", 2], ["i_papas", 0.25]]),
  M("m_volcan", "Volcán de chocolate", "Postres", 4500, ["mesa"], "cocina", [["i_choco", 0.08], ["i_huevo", 1], ["i_helado", 0.05]]),
  M("m_tiramisu", "Tiramisú", "Postres", 4200, ["mesa"], "cocina", [["i_huevo", 1], ["i_choco", 0.03]]),
  M("c_papas", "Papas cajita", "Caja rápida", 2000, ["caja"], "caja", [["i_papas", 0.2], ["i_aceite", 0.04]]),
  M("c_galleta", "Galleta", "Caja rápida", 1200, ["caja"], "caja", [["i_galleta", 1]]),
  M("c_helado1", "Helado 1 bola", "Caja rápida", 1800, ["caja"], "caja", [["i_helado", 0.08]]),
  M("c_helado2", "Helado doble", "Caja rápida", 3000, ["caja"], "caja", [["i_helado", 0.16]]),
  M("c_gaseosa", "Gaseosa lata", "Caja rápida", 1500, ["caja"], "caja", [["i_gaseosa", 1]]),
];

export const COMBOS = [
  { id: "k_burger", name: "Combo Burger", price: 10900, channels: ["mesa"], active: true, items: [{ menu: "m_burger", qty: 1 }, { menu: "m_papas", qty: 1 }, { menu: "m_jugo", qty: 1 }] },
  { id: "k_cerv", name: "Combo Cervecero", price: 8900, channels: ["mesa"], active: true, items: [{ menu: "m_cerveza", qty: 2 }, { menu: "m_papas", qty: 1 }] },
  { id: "k_dulce", name: "Combo Dulce", price: 3800, channels: ["caja"], active: true, items: [{ menu: "c_helado2", qty: 1 }, { menu: "c_galleta", qty: 1 }] },
];

export const makeExpenses = () => {
  const E = (ago, cat, concept, amount) => ({ id: uid(), date: dateStr(Date.now() - ago * DAY), cat, concept, amount });
  return [
    E(12, "Sueldos", "Sueldos garzones", 1400000), E(12, "Sueldos", "Sueldos cocina", 1850000), E(12, "Sueldos", "Sueldo caja", 620000),
    E(10, "Arriendo", "Arriendo del local", 950000), E(8, "Servicios básicos", "Electricidad", 185000),
    E(8, "Servicios básicos", "Agua", 62000), E(6, "Servicios básicos", "Gas", 148000),
    E(5, "Marketing", "Publicidad Instagram", 90000), E(3, "Mantención", "Reparación freidora", 75000), E(1, "Otros", "Insumos de limpieza", 38000),
  ].map((e, i) => ({ ...e, id: "seedE" + i }));
};

/* ---------- lógica de pedidos ---------- */

export function rng(seed) { let x = seed; return () => (x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296; }

export function seedOrders(menu, combos) {
  const r = rng(11), t = rng(99), out = [], now = Date.now();
  let no = 1000;
  for (let d = 13; d >= 0; d--) {
    const day0 = startOfDay(now - d * DAY), wd = new Date(day0).getDay();
    const n = d === 0 ? 5 : 14 + Math.floor(r() * 12) + (wd === 5 || wd === 6 || wd === 0 ? 9 : 0);
    for (let k = 0; k < n; k++) {
      const ts = d === 0 ? day0 + r() * Math.max(now - day0 - 600000, 60000) : day0 + (12 + r() * 11) * 3600000;
      const source = r() < 0.25 ? "caja" : "mesa";
      const pool = [...menu.filter((m) => m.active && m.channels.includes(source)).map((m) => "i:" + m.id), ...combos.filter((c) => c.active && c.channels.includes(source)).map((c) => "k:" + c.id)];
      const cart = {};
      const picks = 1 + Math.floor(r() * (source === "caja" ? 3 : 4));
      for (let p = 0; p < picks; p++) { const key = pool[Math.floor(r() * pool.length)]; cart[key] = (cart[key] || 0) + 1 + Math.floor(r() * 2); }
      const lines = buildLines(cart, menu, combos).map((l) => {
        const p = ts + (1 + t() * 4) * 60000, rd = p + (l.station === "bar" ? 2 + t() * 4 : 6 + t() * 12) * 60000;
        return { ...l, status: "delivered", at: ts, ...(l.station === "caja" ? {} : { preparingAt: p, readyAt: rd, deliveredAt: rd + (1 + t() * 3) * 60000 }) };
      });
      out.push({ id: uid(), no: no++, source, table: source === "mesa" ? 1 + Math.floor(r() * 12) : null, waiter: "Garzón", createdAt: ts, status: "paid", payMethod: PAY[Math.floor(r() * 3)], paidAt: Math.min(ts + 40 * 60000, now), tip: 0, lines, guests: source === "mesa" ? 1 + Math.floor(t() * 5) : 0 });
    }
  }
  return out;
}

// pedidos abiertos para que la demo se vea viva al abrirla
function liveOrders(menu, combos) {
  const now = Date.now(), m = (x) => now - x * 60000;
  const mk = (no, table, guests, minsAgo, picks, extra = {}) => {
    const ts = m(minsAgo);
    const lines = [];
    for (const [key, qty, status, ready] of picks) {
      for (const l of buildLines({ [key]: qty }, menu, combos)) {
        const st = l.kind === "combo" ? "queued" : status;
        lines.push({ ...l, at: ts, status: st, ...(st !== "queued" ? { preparingAt: ts + 60000 } : {}), ...(st === "ready" || st === "delivered" ? { readyAt: m(ready ?? 1) } : {}) });
      }
    }
    return { id: uid(), no, source: "mesa", table, waiter: "Ana", createdAt: ts, status: "open", billRequested: false, guests, lines, ...extra };
  };
  return [
    mk(1996, 2, 2, 5, [["i:m_lomo", 1, "preparing"], ["i:m_papas", 1, "queued"]], { kitchen: "k1" }),
    mk(1997, 4, 3, 11, [["i:m_cerveza", 2, "ready", 1], ["i:m_burger", 1, "preparing"], ["i:m_empanada", 3, "delivered", 8]], { kitchen: "k1" }),
    mk(1998, 7, 8, 16, [["i:m_lomo", 2, "preparing"], ["i:m_salmon", 2, "queued"], ["i:m_jugo", 4, "ready", 2], ["i:m_empanada", 4, "delivered", 12]], { group: [7, 8, 9], kitchen: "k1" }),
    mk(1999, 10, 2, 54, [["i:m_burger", 2, "delivered", 40], ["i:m_cerveza", 2, "delivered", 44], ["i:m_tiramisu", 2, "delivered", 20]], { billRequested: true, kitchen: "k2" }),
  ];
}
export function seedState() {
  return { ingredients: ING, menu: MENU, combos: COMBOS, orders: [...seedOrders(MENU, COMBOS), ...liveOrders(MENU, COMBOS)].map((o, i) => ({ ...o, id: "seed" + i })), joins: { 8: 7, 9: 7 }, expenses: makeExpenses(), carts: {}, nextNo: 2000, roles: SEED_ROLES, users: SEED_USERS, tables: DEFAULT_TABLES, zones: DEFAULT_ZONES, kitchens: DEFAULT_KITCHENS, tableZones: DEFAULT_TABLE_ZONES, notes: {}, spare: [], settings: { buffet: DEFAULT_BUFFET } };
}

/* ---------- reducer ---------- */
