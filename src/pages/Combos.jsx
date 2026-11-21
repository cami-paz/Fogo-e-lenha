import { useState } from "react";
import { uid, cx, money, num } from "../lib/format";
import { itemCost } from "../lib/logic";
import { inp, btnP, btnG, card, Switch, Modal, NumInput, Field, Title } from "../ui/kit";

export function CombosAdmin({ s, d }) {
  const [nw, setNw] = useState(null);
  const normal = (c) => c.items.reduce((a, x) => a + ((s.menu.find((m) => m.id === x.menu) || {}).price || 0) * x.qty, 0);
  const cost = (c) => c.items.reduce((a, x) => a + itemCost(s.menu.find((m) => m.id === x.menu), s.ingredients) * x.qty, 0);
  return (
    <div>
      <Title sub="Agrupa productos con precio especial. Al venderlos, cada parte va a su estación y descuenta su receta." right={<button className={btnP} onClick={() => setNw({ name: "", price: "", where: "mesa", items: [{ menu: s.menu[0].id, qty: 1 }] })}>+ Nuevo combo</button>}>Combos</Title>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {s.combos.map((c) => {
          const n = normal(c), co = cost(c);
          return (
            <div key={c.id} className={cx(card, "p-5", !c.active && "opacity-60")}>
              <div className="flex justify-between items-start mb-2">
                <div><p className="font-display text-xl font-semibold">{c.name}</p><p className="text-xs text-stone-500">{c.channels.includes("caja") ? "Caja" : "Mesa"}</p></div>
                <Switch on={c.active} onChange={() => d({ type: "COMBO_UPDATE", id: c.id, patch: { active: !c.active } })} />
              </div>
              <ul className="text-sm text-stone-600 mb-3">{c.items.map((x, i) => <li key={i}>• {x.qty}× {(s.menu.find((m) => m.id === x.menu) || {}).name}</li>)}</ul>
              <div className="flex items-end justify-between border-t pt-3">
                <div className="text-xs text-stone-500"><p>Suelto: <s>{money(n)}</s></p><p>Ahorro cliente: {money(n - c.price)}</p><p>Margen: <b className="text-emerald-700">{c.price ? num(((c.price - co) / c.price) * 100, 0) : 0}%</b></p></div>
                <div className="w-28"><NumInput value={c.price} onCommit={(v) => d({ type: "COMBO_UPDATE", id: c.id, patch: { price: v } })} /></div>
              </div>
            </div>
          );
        })}
      </div>
      {nw && (
        <Modal title="Nuevo combo" wide onClose={() => setNw(null)}>
          <div className="flex flex-col gap-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Nombre"><input className={inp} value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} /></Field>
              <Field label="Precio combo"><input className={inp} type="number" value={nw.price} onChange={(e) => setNw({ ...nw, price: e.target.value })} /></Field>
              <Field label="Se vende en"><select className={inp} value={nw.where} onChange={(e) => setNw({ ...nw, where: e.target.value })}><option value="mesa">Mesa</option><option value="caja">Caja</option></select></Field>
            </div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Incluye</p>
            {nw.items.map((x, i) => (
              <div key={i} className="flex gap-2 items-center">
                <select className={inp} value={x.menu} onChange={(e) => setNw({ ...nw, items: nw.items.map((y, j) => (j === i ? { ...y, menu: e.target.value } : y)) })}>
                  {s.menu.filter((m) => m.channels.includes(nw.where)).map((m) => <option key={m.id} value={m.id}>{m.name} · {money(m.price)}</option>)}
                </select>
                <input className={inp + " !w-20"} type="number" min="1" value={x.qty} onChange={(e) => setNw({ ...nw, items: nw.items.map((y, j) => (j === i ? { ...y, qty: parseInt(e.target.value) || 1 } : y)) })} />
                <button onClick={() => setNw({ ...nw, items: nw.items.filter((_, j) => j !== i) })} className="text-stone-400 hover:text-red-600 text-xl">×</button>
              </div>
            ))}
            <button className={btnG} onClick={() => setNw({ ...nw, items: [...nw.items, { menu: (s.menu.find((m) => m.channels.includes(nw.where)) || s.menu[0]).id, qty: 1 }] })}>+ Agregar producto</button>
            <button disabled={!nw.name || !(parseFloat(nw.price) > 0) || !nw.items.length} className={btnP} onClick={() => {
              d({ type: "COMBO_ADD", combo: { id: "k_" + uid(), name: nw.name, price: parseFloat(nw.price), channels: [nw.where], active: true, items: nw.items } });
              setNw(null);
            }}>Crear combo</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
