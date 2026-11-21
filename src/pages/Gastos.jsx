import { useState } from "react";
import { useToast } from "../ui/Toast";
import { uid, cx, money, dateStr } from "../lib/format";
import { EXP_CATS } from "../lib/constants";
import { inp, btnP, card, Field, Title, Kpi } from "../ui/kit";

export function Gastos({ s, d }) {
  const toast = useToast();
  const [f, setF] = useState({ date: dateStr(Date.now()), cat: "Sueldos", concept: "", amount: "" });
  const list = [...s.expenses].sort((a, b) => (a.date < b.date ? 1 : -1));
  const month = s.expenses.filter((e) => e.date.slice(0, 7) === dateStr(Date.now()).slice(0, 7));
  const totalMonth = month.reduce((a, e) => a + e.amount, 0);
  const sueldos = month.filter((e) => e.cat === "Sueldos").reduce((a, e) => a + e.amount, 0);
  return (
    <div>
      <Title sub="Registra sueldos, arriendo, cuentas y otros gastos. Entran al reporte de utilidad.">Gastos y sueldos</Title>
      <div className="grid grid-cols-2 gap-3 mb-5 max-w-xl">
        <Kpi label="Gastos del mes" value={money(totalMonth)} />
        <Kpi label="Sueldos del mes" value={money(sueldos)} />
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <div className={cx(card, "p-5 h-fit")}>
          <h3 className="font-display text-lg font-semibold mb-3">Registrar gasto</h3>
          <div className="flex flex-col gap-3">
            <Field label="Fecha"><input type="date" className={inp} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Categoría"><select className={inp} value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{EXP_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Concepto"><input className={inp} placeholder="Ej: Sueldo garzones" value={f.concept} onChange={(e) => setF({ ...f, concept: e.target.value })} /></Field>
            <Field label="Monto (CLP)"><input className={inp} type="number" inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            <button disabled={!f.concept || !(parseFloat(f.amount) > 0)} className={btnP} onClick={() => { d({ type: "EXP_ADD", exp: { id: uid(), date: f.date, cat: f.cat, concept: f.concept, amount: parseFloat(f.amount) } }); toast("Gasto guardado"); setF({ ...f, concept: "", amount: "" }); }}>Guardar gasto</button>
          </div>
        </div>
        <div className={cx(card, "lg:col-span-2 overflow-hidden")}>
          {list.map((e, i) => (
            <div key={e.id} className={cx("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-stone-100")}>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{e.concept}</p>
                <p className="text-xs text-stone-500">{e.date} · <span className="text-violet-700">{e.cat}</span></p>
              </div>
              <p className="font-display text-lg font-semibold">{money(e.amount)}</p>
              <button onClick={() => d({ type: "EXP_DEL", id: e.id })} className="text-stone-400 hover:text-red-600 text-xl px-1" aria-label="Eliminar">×</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
