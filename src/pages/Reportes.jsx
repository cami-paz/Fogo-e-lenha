import { useState } from "react";
import { cx, money, dateStr, num } from "../lib/format";
import { computeReport, downloadCSV } from "../lib/reports";
import { btnG, card, Title, Kpi } from "../ui/kit";

export function BarChart({ data }) {
  const max = Math.max(1, ...data.map((x) => x.value)), W = 600, H = 180, P = 8, bw = (W - P * 2) / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 26}`} className="w-full h-auto">
      {[0, 0.5, 1].map((f) => <line key={f} x1={P} x2={W - P} y1={H - f * (H - 14)} y2={H - f * (H - 14)} stroke="#e7e5e4" />)}
      {data.map((x, i) => {
        const h = (x.value / max) * (H - 14);
        return (
          <g key={i}>
            <rect x={P + i * bw + bw * 0.15} y={H - h} width={bw * 0.7} height={Math.max(h, 0)} rx="3" fill={x.value === max && max > 1 ? "#ea580c" : "#fb923c"} />
            {(data.length <= 14 || i % 5 === 0) && <text x={P + i * bw + bw / 2} y={H + 17} textAnchor="middle" fontSize="11" fill="#78716c">{x.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export function HBars({ rows, color = "bg-orange-500", fmt = money }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="flex flex-col gap-2.5">
      {rows.length === 0 && <p className="text-sm text-stone-400">Sin datos en este período.</p>}
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-sm mb-1"><span className="font-medium truncate pr-2">{r.label}</span><span className="text-stone-500 shrink-0">{r.right || fmt(r.value)}</span></div>
          <div className="h-2 rounded-full bg-stone-100"><div className={cx("h-full rounded-full", color)} style={{ width: (r.value / max) * 100 + "%" }} /></div>
        </div>
      ))}
    </div>
  );
}

export function Reportes({ s }) {
  const [period, setPeriod] = useState("7d");
  const r = computeReport(s, period);
  const label = { hoy: "hoy", "7d": "últimos 7 días", "30d": "últimos 30 días" }[period];
  const margin = r.sales ? (r.gross / r.sales) * 100 : 0;
  const exportCSV = () => {
    const rows = [["VENTAS — " + label], ["Fecha", "Pedido", "Origen", "Mesa", "Producto", "Cantidad", "Precio unitario", "Total", "Método de pago"]];
    r.paid.forEach((o) => o.lines.filter((l) => l.kind !== "part").forEach((l) => rows.push([dateStr(o.paidAt || o.createdAt), o.no, o.source, o.table || "", l.name, l.qty, l.price, l.price * l.qty, o.payMethod])));
    rows.push([], ["GASTOS"], ["Fecha", "Categoría", "Concepto", "Monto"]);
    r.exps.forEach((e) => rows.push([e.date, e.cat, e.concept, e.amount]));
    rows.push([], ["RESUMEN"], ["Ventas", r.sales], ["Costo de ventas", r.cogs], ["Utilidad bruta", r.gross], ["Gastos", r.expenses], ["Utilidad neta", r.net]);
    downloadCSV(`reporte-${period}.csv`, rows);
  };
  return (
    <div>
      <Title sub="Datos de ejemplo + lo que vendas en esta sesión" right={
        <div className="flex gap-2 flex-wrap">
          <button className={btnG} onClick={exportCSV}>Descargar CSV</button>
          <button className={btnG} onClick={() => window.print()}>Imprimir / PDF</button>
        </div>}>Reportes</Title>
      <div className="flex gap-2 mb-5">
        {[["hoy", "Hoy"], ["7d", "7 días"], ["30d", "30 días"]].map(([k, l]) => (
          <button key={k} onClick={() => setPeriod(k)} className={cx("px-4 py-2 rounded-full text-sm font-semibold", period === k ? "bg-stone-900 text-white" : "bg-white border border-stone-200 text-stone-600")}>{l}</button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
        <Kpi label="Ventas" value={money(r.sales)} sub={`${r.orders} pedidos pagados`} />
        <Kpi label="Costo de ventas" value={money(r.cogs)} sub="según recetas" />
        <Kpi label="Utilidad bruta" value={money(r.gross)} tone="text-emerald-600" sub={`Margen ${num(margin, 1)}%`} />
        <Kpi label="Gastos (sueldos, etc.)" value={money(r.expenses)} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Kpi big label="Utilidad neta" value={money(r.net)} tone={r.net >= 0 ? "text-emerald-400" : "text-red-400"} sub="ventas − costo − gastos" />
        <Kpi label="Ticket promedio" value={money(r.ticket)} />
        <Kpi label="Mesas atendidas" value={r.tables} />
        <Kpi label="Por cobrar (mesas abiertas)" value={money(r.pending)} tone="text-violet-600" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <Kpi label="Ticket por comensal" value={money(r.times.perGuest)} sub={`${r.times.guests} comensales`} />
        <Kpi label="Prep. cocina" value={`${num(r.times.cocina, 1)} min`} sub="envío → listo" />
        <Kpi label="Prep. bar" value={`${num(r.times.bar, 1)} min`} sub="envío → listo" />
        <Kpi label="Listo → entregado" value={`${num(r.times.pickup, 1)} min`} sub="velocidad del garzón" />
        <Kpi label="Cancelaciones" value={r.cancels.n} sub={`${money(r.cancels.v)} · ${r.cancels.orders} pedidos`} tone={r.cancels.n ? "text-red-600" : undefined} />
        <Kpi label="Rotación de mesa" value={`${num(r.times.rotation, 0)} min`} sub="apertura → pago" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <div className={cx(card, "p-5 lg:col-span-2")}>
          <h3 className="font-display text-lg font-semibold mb-3">Ventas {period === "hoy" ? "por hora" : "por día"}</h3>
          <BarChart data={r.buckets} />
        </div>
        <div className={cx(card, "p-5")}>
          <h3 className="font-display text-lg font-semibold mb-3">Estado de resultados</h3>
          <table className="w-full text-sm">
            <tbody>
              <tr><td className="py-1.5">Ventas</td><td className="text-right font-semibold">{money(r.sales)}</td></tr>
              <tr><td className="py-1.5 text-stone-500">− Costo de ventas</td><td className="text-right">{money(r.cogs)}</td></tr>
              <tr className="border-t"><td className="py-1.5 font-semibold">Utilidad bruta</td><td className="text-right font-semibold">{money(r.gross)}</td></tr>
              {Object.entries(r.expCat).map(([k, v]) => <tr key={k}><td className="py-1 text-stone-500">− {k}</td><td className="text-right">{money(v)}</td></tr>)}
              <tr className="border-t-2 border-stone-900"><td className="py-2 font-bold">Utilidad neta</td><td className={cx("text-right font-bold", r.net >= 0 ? "text-emerald-600" : "text-red-600")}>{money(r.net)}</td></tr>
            </tbody>
          </table>
          <p className="text-[11px] text-stone-400 mt-2">Propinas ({money(r.tips)}) no se cuentan como venta.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className={cx(card, "p-5")}>
          <h3 className="font-display text-lg font-semibold mb-3">Más vendidos</h3>
          <HBars rows={r.top.map((p) => ({ label: p.name, value: p.units, right: `${p.units} un · ${money(p.rev)}` }))} />
        </div>
        <div className={cx(card, "p-5")}>
          <h3 className="font-display text-lg font-semibold mb-3">Gastos por categoría</h3>
          <HBars color="bg-violet-500" rows={Object.entries(r.expCat).map(([k, v]) => ({ label: k, value: v })).sort((a, b) => b.value - a.value)} />
        </div>
        <div className={cx(card, "p-5")}>
          <h3 className="font-display text-lg font-semibold mb-3">Métodos de pago</h3>
          <HBars color="bg-emerald-500" rows={Object.entries(r.pay).map(([k, v]) => ({ label: k, value: v }))} />
        </div>
      </div>
    </div>
  );
}
