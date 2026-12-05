import { uid } from "./format";
import { guardAdmins } from "./constants";
import { buildLines, usageOf, deduct, restock, takeSpare, groupOf, kitchenOf, invOn } from "./logic";
import { seedState } from "./seed";
import { applyRows } from "./syncmerge";

// Cancela una línea (o todo un combo) de un pedido abierto. Lo cancelado queda en o.cancelled con motivo.
function cancelLine(s, orderId, lineId, reason, by) {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o || o.status !== "open") return s;
  const ln = o.lines.find((l) => l.id === lineId);
  if (!ln) return s;
  const ids = ln.grp ? o.lines.filter((l) => l.grp === ln.grp) : [ln];
  const gone = new Set(ids.map((l) => l.id)), now = Date.now();
  const rest = o.lines.filter((l) => !gone.has(l.id));
  const moved = ids.map((l) => ({ ...l, cancelledAt: now, reason: reason || "", by: by || "", wasStatus: l.status }));
  const back = ids.filter((l) => l.status === "queued"); // lo que cocina aún no tocó vuelve al inventario
  const emptied = rest.length === 0;
  const upd = { ...o, lines: rest, cancelled: [...(o.cancelled || []), ...moved], ...(emptied ? { status: "cancelled", cancelledAt: now, cancelReason: reason || "", billRequested: false } : {}) };
  return {
    ...s,
    orders: s.orders.map((x) => (x === o ? upd : x)),
    joins: emptied ? Object.fromEntries(Object.entries(s.joins || {}).filter(([, v]) => v !== o.table)) : s.joins,
    ingredients: invOn(s) && back.length ? restock(s.ingredients, usageOf(back, s.menu)) : s.ingredients,
  };
}

export function reducer(s, a) {
  switch (a.type) {
    case "LOAD": return a.state;
    case "CLEAR_DEMO": { // quita pedidos y gastos de ejemplo (ids "seed…"); lo real se conserva
      const orders = s.orders.filter((o) => !String(o.id).startsWith("seed"));
      const open = new Set(orders.filter((o) => o.status === "open" && o.table != null).map((o) => o.table));
      return { ...s, orders, expenses: s.expenses.filter((e) => !String(e.id).startsWith("seed")), joins: Object.fromEntries(Object.entries(s.joins || {}).filter(([k, v]) => open.has(v))) };
    }
    case "REMOTE": return applyRows(s, a.rows);
    case "RESET": {
      const seed = seedState();
      const joins = Object.fromEntries(Object.entries(seed.joins).filter(([k, v]) => s.tables.includes(+k) && s.tables.includes(v)));
      const orders = seed.orders.filter((o) => o.source !== "mesa" || o.status !== "open" || s.tables.includes(o.table));
      return { ...seed, orders, joins, users: s.users, roles: s.roles, tables: s.tables, zones: s.zones, kitchens: s.kitchens, tableZones: s.tableZones, settings: s.settings };
    }
    case "CART_ADD": return { ...s, carts: { ...s.carts, [a.cart]: { ...(s.carts[a.cart] || {}), [a.key]: ((s.carts[a.cart] || {})[a.key] || 0) + 1 } } };
    case "CART_DEC": {
      const c = { ...(s.carts[a.cart] || {}) };
      if (!c[a.key]) return s;
      if (c[a.key] <= 1) delete c[a.key]; else c[a.key] -= 1;
      return { ...s, carts: { ...s.carts, [a.cart]: c } };
    }
    case "CART_CLEAR": return { ...s, carts: { ...s.carts, [a.cart]: {} } };
    case "SEND_TABLE": {
      a = { ...a, table: (s.joins || {})[a.table] || a.table };
      const cartKey = "mesa:" + a.table;
      const lines = buildLines(s.carts[cartKey], s.menu, s.combos, s.notes[cartKey]);
      if (!lines.length) return s;
      const ts = Date.now();
      lines.forEach((l) => (l.at = ts));
      const open = s.orders.find((o) => o.source === "mesa" && o.table === a.table && o.status === "open");
      const sp = takeSpare(s, lines, (open && open.kitchen) || kitchenOf(s, a.table), ts); // preparados disponibles salen ya listos
      lines.splice(0, lines.length, ...sp.lines);
      let orders = s.orders, nextNo = s.nextNo;
      if (open) orders = orders.map((o) => (o === open ? { ...o, lines: [...o.lines, ...lines], billRequested: false, group: groupOf(s, a.table), ...(a.guests ? { guests: a.guests } : {}) } : o));
      else orders = [...orders, { id: uid(), no: nextNo++, source: "mesa", table: a.table, waiter: a.waiter, createdAt: ts, status: "open", billRequested: false, guests: a.guests || 0, group: groupOf(s, a.table), kitchen: kitchenOf(s, a.table), lines }];
      return { ...s, orders, nextNo, spare: sp.spare, ingredients: invOn(s) ? deduct(s.ingredients, usageOf(lines, s.menu)) : s.ingredients, carts: { ...s.carts, [cartKey]: {} }, notes: { ...s.notes, [cartKey]: {} } };
    }
    case "LINE_SET": { // cambia de estado un lote (mismo producto) solo dentro de la cocina indicada
      const dk = (s.kitchens[0] || {}).id;
      const inK = (o) => !a.kitchen || (o.kitchen || dk) === a.kitchen;
      const hit = (o, l) => inK(o) && l.station === a.station && l.menuId === a.menuId && l.status === a.from;
      return { ...s, orders: s.orders.map((o) => (o.lines.some((l) => hit(o, l)) ? { ...o, lines: o.lines.map((l) => (hit(o, l) ? { ...l, status: a.to, [a.to + "At"]: Date.now() } : l)) } : o)) };
    }
    case "LINE_DELIVER":
      return { ...s, orders: s.orders.map((o) => (o.lines.some((l) => l.id === a.lineId) ? { ...o, lines: o.lines.map((l) => (l.id === a.lineId ? { ...l, status: "delivered", deliveredAt: Date.now() } : l)) } : o)) };
    case "LINE_CANCEL": return cancelLine(s, a.orderId, a.lineId, a.reason, a.by);
    case "LINE_CHANGE": { // cambia un producto por otro: agrega el nuevo y cancela el anterior
      const o = s.orders.find((x) => x.id === a.orderId);
      const old = o && o.status === "open" && o.lines.find((l) => l.id === a.lineId);
      if (!old || old.kind === "part") return s;
      const add = buildLines({ [a.key]: old.qty }, s.menu, s.combos);
      if (!add.length) return s;
      const ts = Date.now(); add.forEach((l) => (l.at = ts));
      const sp = takeSpare(s, add, o.kitchen || kitchenOf(s, o.table), ts);
      const s2 = { ...s, spare: sp.spare, orders: s.orders.map((x) => (x === o ? { ...o, lines: [...o.lines, ...sp.lines], billRequested: false } : x)), ingredients: invOn(s) ? deduct(s.ingredients, usageOf(sp.lines, s.menu)) : s.ingredients };
      return cancelLine(s2, a.orderId, a.lineId, a.reason || "Cambio de producto", a.by);
    }
    case "ORDER_CANCEL": {
      const o = s.orders.find((x) => x.id === a.orderId);
      if (!o || o.status !== "open") return s;
      const now = Date.now();
      const moved = o.lines.map((l) => ({ ...l, cancelledAt: now, reason: a.reason || "", by: a.by || "", wasStatus: l.status }));
      const back = o.lines.filter((l) => l.status === "queued");
      return {
        ...s,
        orders: s.orders.map((x) => (x === o ? { ...o, lines: [], cancelled: [...(o.cancelled || []), ...moved], status: "cancelled", cancelledAt: now, cancelReason: a.reason || "", billRequested: false } : x)),
        joins: Object.fromEntries(Object.entries(s.joins || {}).filter(([, v]) => v !== o.table)),
        ingredients: invOn(s) && back.length ? restock(s.ingredients, usageOf(back, s.menu)) : s.ingredients,
      };
    }
    case "CANCEL_ACK": { // cocina/bar responde al aviso: "Entendido" (no se hizo) o "Preparado" (queda disponible para otro pedido)
      const o = s.orders.find((x) => x.id === a.orderId);
      const c = o && (o.cancelled || []).find((x) => x.id === a.cancelId);
      if (!c || c.ack) return s;
      const now = Date.now();
      const orders = s.orders.map((x) => (x === o ? { ...o, cancelled: o.cancelled.map((y) => (y === c ? { ...y, ack: a.spare ? "spare" : "done", ackAt: now, ackBy: a.by || "" } : y)) } : x));
      if (!a.spare || !c.menuId) return { ...s, orders };
      const entry = { id: uid(), menuId: c.menuId, name: c.name, qty: c.qty, station: c.station, kitchen: o.kitchen || (s.kitchens[0] || {}).id, at: now };
      // si cocina no lo había iniciado, el stock ya se había devuelto: se vuelve a descontar porque sí se preparó
      const ingredients = invOn(s) && c.wasStatus === "queued" ? deduct(s.ingredients, usageOf([c], s.menu)) : s.ingredients;
      return { ...s, orders, ingredients, spare: [...(s.spare || []).filter((x) => now - x.at < 20 * 60000), entry] };
    }
    case "SPARE_DROP": return { ...s, spare: (s.spare || []).filter((x) => x.id !== a.id) };
    case "BILL_REQUEST": return { ...s, orders: s.orders.map((o) => (o.id === a.orderId ? { ...o, billRequested: true } : o)) };
    case "PAY": {
      const po = s.orders.find((o) => o.id === a.orderId);
      const joins = Object.fromEntries(Object.entries(s.joins || {}).filter(([, v]) => !po || v !== po.table)); // al pagar, las mesas unidas se liberan
      return { ...s, joins, orders: s.orders.map((o) => (o.id === a.orderId ? { ...o, status: "paid", payMethod: a.method, tip: a.tip || 0, paidAt: Date.now() } : o)) };
    }
    case "JOIN": {
      const main = a.main;
      const others = [...new Set(a.others)].filter((n) => n !== main && s.tables.includes(n) && !(s.joins || {})[n]);
      if (!others.length || (s.joins || {})[main]) return s;
      const joins = { ...(s.joins || {}) };
      for (const n of others) { for (const k of Object.keys(joins)) if (joins[k] === n) joins[k] = main; joins[n] = main; }
      let orders = [...s.orders];
      const isOpen = (t) => (o) => o.source === "mesa" && o.table === t && o.status === "open";
      const carts = { ...s.carts }, notes = { ...s.notes };
      for (const n of others) {
        const oo = orders.find(isOpen(n));
        if (oo) {
          const mo = orders.find(isOpen(main));
          orders = mo
            ? orders.filter((o) => o !== oo).map((o) => (o === mo ? { ...mo, lines: [...mo.lines, ...oo.lines], billRequested: mo.billRequested || oo.billRequested, createdAt: Math.min(mo.createdAt, oo.createdAt), guests: (mo.guests || 0) + (oo.guests || 0) } : o))
            : orders.map((o) => (o === oo ? { ...oo, table: main } : o));
        }
        const c = carts["mesa:" + n];
        if (c) { const mc = { ...(carts["mesa:" + main] || {}) }; for (const [k, v] of Object.entries(c)) mc[k] = (mc[k] || 0) + v; carts["mesa:" + main] = mc; }
        delete carts["mesa:" + n]; delete notes["mesa:" + n];
      }
      const group = groupOf({ joins }, main);
      orders = orders.map((o) => (isOpen(main)(o) ? { ...o, group } : o));
      return { ...s, joins, orders, carts, notes };
    }
    case "UNJOIN": {
      const joins = { ...(s.joins || {}) };
      const main = joins[a.n] || a.n;
      if (joins[a.n]) delete joins[a.n]; else for (const k of Object.keys(joins)) if (joins[k] === a.n) delete joins[k];
      const group = groupOf({ joins }, main);
      return { ...s, joins, orders: s.orders.map((o) => (o.source === "mesa" && o.table === main && o.status === "open" ? { ...o, group } : o)) };
    }
    case "NUDGE": // "apurar": el garzón avisa a cocina/bar que ese ítem corre prisa
      return { ...s, orders: s.orders.map((o) => (o.id === a.orderId ? { ...o, lines: o.lines.map((l) => (l.menuId === a.menuId && (l.status === "queued" || l.status === "preparing") ? { ...l, nudgeAt: Date.now() } : l)) } : o)) };
    case "CAJA_SALE": {
      const lines = buildLines(s.carts.caja, s.menu, s.combos);
      if (!lines.length) return s;
      const ts = Date.now();
      lines.forEach((l) => (l.at = ts));
      const o = { id: a.id || uid(), no: s.nextNo, source: "caja", table: null, waiter: a.cashier, createdAt: ts, status: "paid", payMethod: a.method, paidAt: ts, tip: 0, lines };
      return { ...s, orders: [...s.orders, o], nextNo: s.nextNo + 1, ingredients: invOn(s) ? deduct(s.ingredients, usageOf(lines, s.menu)) : s.ingredients, carts: { ...s.carts, caja: {} } };
    }
    case "BUFFET_SALE": { // buffet por peso: kg netos × precio por kilo
      const kg = Math.round((a.kg || 0) * 1000) / 1000;
      if (!(kg > 0) || !(a.price > 0)) return s;
      const ts = Date.now();
      const line = { id: uid(), kind: "item", menuId: null, name: "Buffet por peso", price: a.price, qty: kg, unit: "kg", station: "caja", status: "delivered", at: ts, note: "" };
      const o = { id: a.id || uid(), no: s.nextNo, source: "caja", table: null, waiter: a.cashier, createdAt: ts, status: "paid", payMethod: a.method, paidAt: ts, tip: 0, guests: 0, lines: [line] };
      return { ...s, orders: [...s.orders, o], nextNo: s.nextNo + 1 };
    }
    case "MENU_UPDATE": return { ...s, menu: s.menu.map((m) => (m.id === a.id ? { ...m, ...a.patch } : m)) };
    case "MENU_ADD": return { ...s, menu: [...s.menu, a.item] };
    case "COMBO_UPDATE": return { ...s, combos: s.combos.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) };
    case "COMBO_ADD": return { ...s, combos: [...s.combos, a.combo] };
    case "ING_ADJUST": return { ...s, ingredients: s.ingredients.map((g) => (g.id === a.id ? { ...g, stock: Math.max(0, +(g.stock + a.delta).toFixed(3)) } : g)) };
    case "ING_BUY": return { ...s, ingredients: s.ingredients.map((g) => (g.id === a.id ? { ...g, stock: +(g.stock + a.qty).toFixed(3), cost: a.cost > 0 ? a.cost : g.cost } : g)) };
    case "ING_UPDATE": return { ...s, ingredients: s.ingredients.map((g) => (g.id === a.id ? { ...g, ...a.patch } : g)) };
    case "ING_ADD": return { ...s, ingredients: [...s.ingredients, a.ing] };
    case "EXP_ADD": return { ...s, expenses: [a.exp, ...s.expenses] };
    case "EXP_DEL": return { ...s, expenses: s.expenses.filter((e) => e.id !== a.id) };
    case "USER_ADD": {
      if (s.users.some((u) => u.username === a.user.username)) return s;
      return guardAdmins(s, { ...s, users: [...s.users, a.user] });
    }
    case "USER_UPDATE": {
      if (a.patch.username && s.users.some((u) => u.username === a.patch.username && u.id !== a.id)) return s;
      return guardAdmins(s, { ...s, users: s.users.map((u) => (u.id === a.id ? { ...u, ...a.patch } : u)) });
    }
    case "USER_DEL": return guardAdmins(s, { ...s, users: s.users.filter((u) => u.id !== a.id) });
    case "USER_LOGIN": return { ...s, users: s.users.map((u) => (u.id === a.id ? { ...u, lastLogin: Date.now() } : u)) };
    case "ROLE_ADD": return { ...s, roles: { ...s.roles, [a.id]: a.role } };
    case "ROLE_UPDATE": {
      if (!s.roles[a.id] || s.roles[a.id].locked) return s;
      return { ...s, roles: { ...s.roles, [a.id]: { ...s.roles[a.id], ...a.patch } } };
    }
    case "ROLE_DEL": {
      if (!s.roles[a.id] || s.roles[a.id].locked || s.users.some((u) => u.roleId === a.id)) return s;
      const roles = { ...s.roles };
      delete roles[a.id];
      return { ...s, roles };
    }
    case "CART_NOTE": {
      const m = { ...(s.notes[a.cart] || {}) };
      if (a.text) m[a.key] = a.text; else delete m[a.key];
      return { ...s, notes: { ...s.notes, [a.cart]: m } };
    }
    case "TABLE_ADD": {
      const n = Math.max(0, ...s.tables) + 1;
      return { ...s, tables: [...s.tables, n], tableZones: { ...s.tableZones, [n]: a.zone || (s.zones[0] || {}).id } };
    }
    case "TABLE_ZONE": return { ...s, tableZones: { ...s.tableZones, [a.n]: a.zone } };
    case "ZONES_SET": return { ...s, zones: a.zones };
    case "KITCHENS_SET": return { ...s, kitchens: a.kitchens };
    case "TABLE_DEL": {
      if (s.orders.some((o) => o.source === "mesa" && o.table === a.n && o.status === "open")) return s;
      if ((s.joins || {})[a.n] || Object.values(s.joins || {}).includes(a.n)) return s;
      return { ...s, tables: s.tables.filter((x) => x !== a.n), tableZones: Object.fromEntries(Object.entries(s.tableZones || {}).filter(([k]) => +k !== a.n)) };
    }
    case "SETTINGS": return { ...s, settings: { ...s.settings, ...a.patch } };
    default: return s;
  }
}

/* ---------- reportes ---------- */
