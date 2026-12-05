import { useState } from "react";
import { uid, cx, money, num } from "../lib/format";
import { itemCost } from "../lib/logic";
import { inp, btnP, btnG, card, Switch, Modal, NumInput, Field, Title } from "../ui/kit";

export function RecipeEditor({ item, s, d, onClose }) {
  const [rows, setRows] = useState(item.recipe.map((r) => ({ ...r })));
  const cost = rows.reduce((a, r) => { const g = s.ingredients.find((x) => x.id === r.ing); return a + (g ? g.cost * (parseFloat(r.qty) || 0) : 0); }, 0);
  return (
    <Modal title={`Receta · ${item.name}`} onClose={onClose} wide>
      <p className="text-sm text-stone-500 mb-3">Qué insumos y cuánto se descuenta por cada unidad vendida.</p>
      <div className="flex flex-col gap-2 mb-3">
        {rows.map((r, i) => {
          const g = s.ingredients.find((x) => x.id === r.ing);
          return (
            <div key={i} className="flex gap-2 items-center">
              <select className={inp} value={r.ing} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, ing: e.target.value } : x)))}>
                {s.ingredients.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.unit})</option>)}
              </select>
              <input className={inp + " !w-24"} type="number" step="any" value={r.qty} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
              <span className="text-xs text-stone-500 w-12">{g ? g.unit : ""}</span>
              <button onClick={() => setRows(rows.filter((_, j) => j !== i))} className="text-stone-400 hover:text-red-600 text-xl">×</button>
            </div>
          );
        })}
      </div>
      <button className={btnG} onClick={() => setRows([...rows, { ing: s.ingredients[0].id, qty: 1 }])}>+ Agregar insumo</button>
      <div className="flex justify-between items-center mt-5 pt-4 border-t">
        <div className="text-sm"><p>Costo: <b>{money(cost)}</b> · Precio: <b>{money(item.price)}</b></p><p className="text-emerald-700 font-semibold">Margen {item.price ? num(((item.price - cost) / item.price) * 100, 0) : 0}%</p></div>
        <button className={btnP} onClick={() => { d({ type: "MENU_UPDATE", id: item.id, patch: { recipe: rows.filter((r) => parseFloat(r.qty) > 0).map((r) => ({ ing: r.ing, qty: parseFloat(r.qty) })) } }); onClose(); }}>Guardar receta</button>
      </div>
    </Modal>
  );
}

export function MenuAdmin({ s, d }) {
  const [rec, setRec] = useState(null);
  const [nw, setNw] = useState(null);
  const cats = [...new Set(s.menu.map((m) => m.category))];
  const dupCode = (m) => !!(m.barcode || "").trim() && s.menu.some((x) => x.id !== m.id && (x.barcode || "").trim() === m.barcode.trim());
  return (
    <div>
      <Title sub="Precio, disponibilidad y receta de cada producto. El switch apaga un producto al instante en todas las vistas." right={<button className={btnP} onClick={() => setNw({ name: "", category: "Entradas", price: "", where: "mesa" })}>+ Nuevo producto</button>}>Menú y recetas</Title>
      {cats.map((c) => (
        <div key={c} className="mb-6">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500 mb-2">{c}</p>
          <div className={cx(card, "overflow-hidden")}>
            {s.menu.filter((m) => m.category === c).map((m, i) => {
              const cost = itemCost(m, s.ingredients), mg = m.price ? ((m.price - cost) / m.price) * 100 : 0;
              return (
                <div key={m.id} className={cx("flex items-center gap-3 px-4 py-3 flex-wrap", i > 0 && "border-t border-stone-100")}>
                  <div className="flex-1 min-w-[150px]">
                    <p className={cx("font-semibold", !m.active && "text-stone-400")}>{m.name}</p>
                    <p className="text-xs text-stone-500">{m.channels.includes("caja") ? "Caja" : "Mesa"} · va a {m.station} · costo {money(cost)} · <span className={mg >= 60 ? "text-emerald-700" : mg >= 40 ? "text-amber-700" : "text-red-600"}>margen {num(mg, 0)}%</span></p>
                  </div>
                  <div className="w-40">
                    <input aria-label={`Código de barras de ${m.name}`} placeholder="Código de barras" defaultValue={m.barcode || ""} key={m.id + (m.barcode || "")} inputMode="numeric"
                      onBlur={(e) => { const v = e.target.value.trim(); if (v !== (m.barcode || "")) d({ type: "MENU_UPDATE", id: m.id, patch: { barcode: v } }); }}
                      className={cx(inp, "font-mono !py-2 text-sm", dupCode(m) && "!border-red-500")} />
                    {dupCode(m) && <p className="text-[11px] text-red-600 mt-0.5">Repetido en otro producto</p>}
                  </div>
                  <div className="w-28"><NumInput value={m.price} onCommit={(n) => d({ type: "MENU_UPDATE", id: m.id, patch: { price: n } })} /></div>
                  <button className={btnG + " min-w-[116px]"} onClick={() => setRec(m)}>Receta ({m.recipe.length})</button>
                  <Switch on={m.active} onChange={() => d({ type: "MENU_UPDATE", id: m.id, patch: { active: !m.active } })} />
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {rec && <RecipeEditor item={rec} s={s} d={d} onClose={() => setRec(null)} />}
      {nw && (
        <Modal title="Nuevo producto" onClose={() => setNw(null)}>
          <div className="flex flex-col gap-3">
            <Field label="Nombre"><input className={inp} value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} /></Field>
            <Field label="Categoría"><input className={inp} list="cats" value={nw.category} onChange={(e) => setNw({ ...nw, category: e.target.value })} /><datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Precio"><input className={inp} type="number" value={nw.price} onChange={(e) => setNw({ ...nw, price: e.target.value })} /></Field>
            <Field label="Código de barras (opcional)"><input className={inp + " font-mono"} inputMode="numeric" value={nw.barcode || ""} onChange={(e) => setNw({ ...nw, barcode: e.target.value })} /></Field>
            <Field label="Se vende en / va a">
              <select className={inp} value={nw.where} onChange={(e) => setNw({ ...nw, where: e.target.value })}>
                <option value="mesa">Mesa → Cocina</option><option value="bar">Mesa → Bar</option><option value="caja">Caja (entrega inmediata)</option>
              </select>
            </Field>
            <button disabled={!nw.name || !(parseFloat(nw.price) > 0)} className={btnP} onClick={() => {
              const caja = nw.where === "caja";
              d({ type: "MENU_ADD", item: { id: "m_" + uid(), name: nw.name, category: nw.category, price: parseFloat(nw.price), channels: [caja ? "caja" : "mesa"], station: nw.where === "mesa" ? "cocina" : nw.where, active: true, recipe: [], barcode: (nw.barcode || "").trim() } });
              setNw(null);
            }}>Crear producto</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
