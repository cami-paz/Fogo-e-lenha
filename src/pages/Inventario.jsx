import { useState } from "react";
import { uid, cx, money, num } from "../lib/format";
import { inp, btnP, btnG, card, Modal, Field, Title } from "../ui/kit";

export function Inventario({ s, d }) {
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [modal, setModal] = useState(null);
  const [f, setF] = useState({});
  const list = s.ingredients.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()) && (!onlyLow || g.stock <= g.min));
  const low = s.ingredients.filter((g) => g.stock <= g.min).length;
  const value = s.ingredients.reduce((a, g) => a + g.stock * g.cost, 0);
  const close = () => { setModal(null); setF({}); };
  return (
    <div>
      <Title sub="Se descuenta solo al vender, según la receta de cada producto" right={<button className={btnP} onClick={() => { setF({ unit: "un", stock: 0, min: 0, cost: 0 }); setModal({ t: "new" }); }}>+ Nuevo insumo</button>}>Inventario</Title>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className={cx(card, "p-4")}><p className="text-xs text-stone-500">Insumos</p><p className="font-display text-2xl font-semibold">{s.ingredients.length}</p></div>
        <div className={cx(card, "p-4", low > 0 && "border-red-300 bg-red-50")}><p className="text-xs text-stone-500">Bajo mínimo</p><p className={cx("font-display text-2xl font-semibold", low > 0 && "text-red-600")}>{low}</p></div>
        <div className={cx(card, "p-4")}><p className="text-xs text-stone-500">Valor en bodega</p><p className="font-display text-2xl font-semibold">{money(value)}</p></div>
      </div>
      <div className="flex gap-3 mb-4 flex-wrap">
        <input className={inp + " max-w-xs"} placeholder="Buscar insumo…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Solo stock bajo</label>
      </div>
      <div className={cx(card, "overflow-hidden")}>
        {list.map((g, i) => {
          const isLow = g.stock <= g.min;
          return (
            <div key={g.id} className={cx("flex items-center gap-3 px-4 py-3 flex-wrap", i > 0 && "border-t border-stone-100")}>
              <div className="flex-1 min-w-[160px]">
                <p className="font-semibold">{g.name}</p>
                <p className="text-xs text-stone-500">Costo {money(g.cost)} / {g.unit} · mínimo {g.min}</p>
              </div>
              <div className="w-32">
                <p className={cx("font-display text-xl font-semibold", isLow && "text-red-600")}>{num(g.stock)} <span className="text-xs text-stone-500 font-sans">{g.unit}</span></p>
                <div className="h-1.5 rounded-full bg-stone-100 mt-1"><div className={cx("h-full rounded-full", isLow ? "bg-red-500" : "bg-emerald-500")} style={{ width: Math.min(100, (g.stock / Math.max(g.min * 3, 1)) * 100) + "%" }} /></div>
              </div>
              <div className="flex gap-2">
                <button className={btnG} onClick={() => { setF({ qty: 0, cost: g.cost }); setModal({ t: "buy", g }); }}>Compra</button>
                <button className={btnG} onClick={() => { setF({ delta: 0 }); setModal({ t: "adj", g }); }}>Ajuste</button>
              </div>
            </div>
          );
        })}
        {list.length === 0 && <p className="p-6 text-center text-stone-400">Sin resultados.</p>}
      </div>

      {modal?.t === "buy" && (
        <Modal title={`Ingresar compra · ${modal.g.name}`} onClose={close}>
          <div className="flex flex-col gap-3">
            <Field label={`Cantidad (${modal.g.unit})`}><input className={inp} type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
            <Field label={`Costo por ${modal.g.unit}`}><input className={inp} type="number" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
            <button className={btnP} onClick={() => { d({ type: "ING_BUY", id: modal.g.id, qty: parseFloat(f.qty) || 0, cost: parseFloat(f.cost) || 0 }); close(); }}>Guardar compra</button>
          </div>
        </Modal>
      )}
      {modal?.t === "adj" && (
        <Modal title={`Ajuste · ${modal.g.name}`} onClose={close}>
          <p className="text-sm text-stone-500 mb-3">Usa número negativo para mermas o pérdidas (ej: -2).</p>
          <Field label={`Cantidad (${modal.g.unit})`}><input className={inp} type="number" value={f.delta} onChange={(e) => setF({ ...f, delta: e.target.value })} /></Field>
          <button className={btnP + " w-full mt-4"} onClick={() => { d({ type: "ING_ADJUST", id: modal.g.id, delta: parseFloat(f.delta) || 0 }); close(); }}>Aplicar ajuste</button>
        </Modal>
      )}
      {modal?.t === "new" && (
        <Modal title="Nuevo insumo" onClose={close}>
          <div className="flex flex-col gap-3">
            <Field label="Nombre"><input className={inp} value={f.name || ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Unidad"><select className={inp} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{["un", "kg", "lt", "g", "ml"].map((u) => <option key={u}>{u}</option>)}</select></Field>
              <Field label="Costo por unidad"><input className={inp} type="number" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
              <Field label="Stock inicial"><input className={inp} type="number" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></Field>
              <Field label="Stock mínimo"><input className={inp} type="number" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} /></Field>
            </div>
            <button disabled={!f.name} className={btnP} onClick={() => { d({ type: "ING_ADD", ing: { id: "i_" + uid(), name: f.name, unit: f.unit, stock: parseFloat(f.stock) || 0, min: parseFloat(f.min) || 0, cost: parseFloat(f.cost) || 0 } }); close(); }}>Crear insumo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
