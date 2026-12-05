import { useState } from "react";
import { Modal, inp } from "../ui/kit";
import { cx, money } from "../lib/format";
import { canAdd, CANCEL_REASONS } from "../lib/logic";
import { useToast } from "../ui/Toast";

const ST = { queued: "En cola", preparing: "Preparando", ready: "Listo", delivered: "Entregado" };
const bad = (st) => st === "preparing" || st === "ready";

function Reasons({ value, onChange }) {
  return (
    <div className="mb-4">
      <p className="text-xs font-bold uppercase tracking-wide text-stone-500 mb-2">Motivo</p>
      <div className="flex flex-wrap gap-2">
        {CANCEL_REASONS.map((r) => (
          <button key={r} onClick={() => onChange(r)} aria-pressed={value === r} className={cx("rounded-full px-3 py-2 text-sm font-semibold border", value === r ? "bg-stone-900 text-white border-stone-900" : "bg-white border-stone-300 text-stone-700")}>{r}</button>
        ))}
      </div>
    </div>
  );
}

// Pedido de la mesa con dos botones por producto: Cambiar | Cancelar (cada uno pide confirmación), y cancelar el pedido completo.
export function OrderItems({ s, d, order, by, label, onOrderCancelled }) {
  const toast = useToast();
  const [act, setAct] = useState(null); // { type: "cancel"|"change"|"order", line? }
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(null);
  const items = order.lines.filter((l) => l.kind !== "part");
  const close = () => { setAct(null); setPick(null); setQ(""); setReason(CANCEL_REASONS[0]); };
  const l = act && act.line;

  const options = [
    ...s.combos.filter((c) => c.active && c.channels.includes("mesa")).map((c) => ({ key: "k:" + c.id, name: c.name, price: c.price })),
    ...s.menu.filter((m) => m.active && m.channels.includes("mesa")).map((m) => ({ key: "i:" + m.id, name: m.name, price: m.price })),
  ].filter((x) => canAdd(x.key, {}, s) && (!q.trim() || x.name.toLowerCase().includes(q.trim().toLowerCase())));

  const doCancel = () => { d({ type: "LINE_CANCEL", orderId: order.id, lineId: l.id, reason, by }); toast(`Cancelado: ${l.qty}× ${l.name}`); close(); };
  const doChange = () => { d({ type: "LINE_CHANGE", orderId: order.id, lineId: l.id, key: pick.key, reason: "Cambio de producto", by }); toast(`Cambiado: ${l.name} → ${pick.name}`); close(); };
  const doOrder = () => { d({ type: "ORDER_CANCEL", orderId: order.id, reason, by }); toast(`Pedido cancelado · ${label}`); close(); if (onOrderCancelled) onOrderCancelled(); };

  return (
    <div className="px-4 pt-4">
      <details open className="bg-white rounded-2xl border border-stone-200">
        <summary className="px-4 py-3 text-sm font-bold cursor-pointer">Pedido de la mesa · cancelar o cambiar</summary>
        <ul className="px-3 pb-2">
          {items.length === 0 && <li className="text-sm text-stone-400 py-2 px-1">Sin productos.</li>}
          {items.map((x) => (
            <li key={x.id} className="py-2.5 px-1 border-t border-stone-100 first:border-t-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold">{x.unit === "kg" ? `${x.name} ${x.qty} kg` : `${x.qty}× ${x.name}`}</p>
                <span className="text-xs text-stone-500 shrink-0">{x.kind === "combo" ? "Combo" : ST[x.status] || x.status} · {money(x.price * x.qty)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button onClick={() => setAct({ type: "change", line: x })} className="rounded-xl border border-stone-300 bg-white py-2.5 text-sm font-semibold">Cambiar</button>
                <button onClick={() => setAct({ type: "cancel", line: x })} className="rounded-xl border border-red-300 bg-red-50 text-red-700 py-2.5 text-sm font-semibold">Cancelar</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="px-4 pb-4 pt-1">
          <button onClick={() => setAct({ type: "order" })} className="w-full rounded-xl border border-red-300 text-red-700 py-2.5 text-sm font-semibold">Cancelar pedido completo</button>
        </div>
      </details>

      {act && act.type === "cancel" && (
        <Modal title="Cancelar producto" onClose={close}>
          <p className="text-base font-semibold mb-1">{l.qty}× {l.name}</p>
          {bad(l.status) && <p className="text-xs rounded-lg bg-amber-50 border border-amber-300 text-amber-800 px-3 py-2 mb-3">Ya está {ST[l.status].toLowerCase()}: se avisa a cocina/bar y queda registrado como pérdida.</p>}
          <Reasons value={reason} onChange={setReason} />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={close} className="rounded-xl border border-stone-300 py-3 font-semibold">Volver</button>
            <button onClick={doCancel} className="rounded-xl bg-red-600 text-white py-3 font-bold">Confirmar cancelación</button>
          </div>
        </Modal>
      )}
      {act && act.type === "change" && (
        <Modal title="Cambiar producto" onClose={close}>
          <p className="text-sm text-stone-600 mb-2">Cambiar <b>{l.qty}× {l.name}</b> por:</p>
          <input className={inp + " mb-2"} placeholder="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="max-h-56 overflow-y-auto border border-stone-200 rounded-xl divide-y divide-stone-100 mb-3">
            {options.length === 0 && <li className="p-3 text-sm text-stone-400">Sin resultados.</li>}
            {options.map((x) => (
              <li key={x.key}><button onClick={() => setPick(x)} aria-pressed={pick && pick.key === x.key} className={cx("w-full flex justify-between px-3 py-2.5 text-sm text-left", pick && pick.key === x.key && "bg-orange-50 font-bold")}><span>{x.name}</span><span className="text-stone-500">{money(x.price)}</span></button></li>
            ))}
          </ul>
          {pick && <p className="text-sm font-semibold mb-3 rounded-lg bg-stone-100 px-3 py-2">{l.name} → {pick.name}</p>}
          {bad(l.status) && <p className="text-xs rounded-lg bg-amber-50 border border-amber-300 text-amber-800 px-3 py-2 mb-3">El anterior ya está {ST[l.status].toLowerCase()}: queda como pérdida.</p>}
          <div className="grid grid-cols-2 gap-2">
            <button onClick={close} className="rounded-xl border border-stone-300 py-3 font-semibold">Volver</button>
            <button disabled={!pick} onClick={doChange} className="rounded-xl bg-orange-500 disabled:opacity-40 text-white py-3 font-bold">Confirmar cambio</button>
          </div>
        </Modal>
      )}
      {act && act.type === "order" && (
        <Modal title="Cancelar pedido completo" onClose={close}>
          <p className="text-sm text-stone-600 mb-3">Se cancelan todos los productos de <b>{label}</b> ({money(order.lines.reduce((a, x) => a + x.price * x.qty, 0))}) y la mesa queda libre.</p>
          <Reasons value={reason} onChange={setReason} />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={close} className="rounded-xl border border-stone-300 py-3 font-semibold">Volver</button>
            <button onClick={doOrder} className="rounded-xl bg-red-600 text-white py-3 font-bold">Confirmar cancelación</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
