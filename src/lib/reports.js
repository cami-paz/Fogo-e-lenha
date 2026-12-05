import { DAY, startOfDay } from "./format";
import { itemCost, orderTotal } from "./logic";

export const periodStart = (p) => { const s0 = startOfDay(Date.now()); return p === "hoy" ? s0 : p === "7d" ? s0 - 6 * DAY : s0 - 29 * DAY; };

export function computeReport(s, period) {
  const start = periodStart(period), s0 = startOfDay(Date.now());
  const paid = s.orders.filter((o) => o.status === "paid" && (o.paidAt || o.createdAt) >= start);
  const byId = Object.fromEntries(s.menu.map((m) => [m.id, m]));
  const cc = {};
  const unit = (id) => (id in cc ? cc[id] : (cc[id] = itemCost(byId[id], s.ingredients)));
  let sales = 0, cogs = 0, tips = 0, tables = 0;
  const prod = {}, pay = {};
  const buckets = period === "hoy"
    ? Array.from({ length: 14 }, (_, i) => ({ label: `${10 + i}h`, from: s0 + (10 + i) * 3600000, to: s0 + (11 + i) * 3600000, value: 0 }))
    : Array.from({ length: period === "7d" ? 7 : 30 }, (_, i) => { const n = period === "7d" ? 7 : 30, t = s0 - (n - 1 - i) * DAY, d = new Date(t); return { label: `${d.getDate()}/${d.getMonth() + 1}`, from: t, to: t + DAY, value: 0 }; });
  for (const o of paid) {
    const tot = orderTotal(o);
    sales += tot; tips += o.tip || 0;
    if (o.source === "mesa") tables++;
    pay[o.payMethod] = (pay[o.payMethod] || 0) + tot;
    const t = o.paidAt || o.createdAt;
    const b = buckets.find((x) => t >= x.from && t < x.to);
    if (b) b.value += tot;
    for (const l of o.lines) {
      if (l.kind !== "combo" && l.menuId) cogs += unit(l.menuId) * l.qty;
      if (l.kind !== "part") { const p = prod[l.name] || (prod[l.name] = { name: l.name, units: 0, rev: 0 }); p.units += l.qty; p.rev += l.price * l.qty; }
    }
  }
  let cancelN = 0, cancelV = 0, cancelO = 0;
  for (const o of s.orders) {
    const cs = (o.cancelled || []).filter((c) => (c.cancelledAt || 0) >= start && c.kind !== "part");
    cancelN += cs.length; cancelV += cs.reduce((a, c) => a + c.price * c.qty, 0);
    if (o.status === "cancelled" && (o.cancelledAt || 0) >= start) cancelO++;
  }
  const exps = s.expenses.filter((e) => new Date(e.date + "T00:00:00").getTime() >= start);
  const expCat = {};
  let expenses = 0;
  for (const e of exps) { expCat[e.cat] = (expCat[e.cat] || 0) + e.amount; expenses += e.amount; }
  const pending = s.orders.filter((o) => o.status === "open").reduce((a, o) => a + orderTotal(o), 0);
  // tiempos operativos (minutos) a partir de las marcas de tiempo de cada línea
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length / 60000 : 0);
  const prep = { cocina: [], bar: [] }, pick = [], rot = [];
  let gSales = 0, guests = 0;
  for (const o of paid) {
    if (o.source !== "mesa") continue;
    if (o.paidAt) rot.push(o.paidAt - o.createdAt);
    if (o.guests) { gSales += orderTotal(o); guests += o.guests; }
    for (const l of o.lines) {
      if (l.kind === "combo" || !l.readyAt || !prep[l.station]) continue;
      prep[l.station].push(l.readyAt - (l.at || o.createdAt));
      if (l.deliveredAt) pick.push(l.deliveredAt - l.readyAt);
    }
  }
  const times = { cocina: avg(prep.cocina), bar: avg(prep.bar), pickup: avg(pick), rotation: avg(rot), perGuest: guests ? gSales / guests : 0, guests };
  const gross = sales - cogs;
  return {
    sales, cogs, gross, expenses, net: gross - expenses, tips, orders: paid.length, tables, ticket: paid.length ? sales / paid.length : 0, pending,
    cancels: { n: cancelN, v: cancelV, orders: cancelO }, times, buckets, pay, expCat, paid, exps, top: Object.values(prod).sort((a, b) => b.units - a.units).slice(0, 8),
  };
}

export function downloadCSV(name, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = "\ufeff" + rows.map((r) => r.map(esc).join(";")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
}

/* ---------- UI base ---------- */
