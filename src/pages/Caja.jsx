import ScanBox from "../components/ScanBox";
import { useState } from "react";
import { useToast } from "../ui/Toast";
import { cx, money, startOfDay, ago, uid, num } from "../lib/format";
import { ReceiptModal } from "../components/Receipt";
import { PAY, moduleOn } from "../lib/constants";
import { buildLines, canAdd, orderTotal, orderLabel } from "../lib/logic";
import { inp, card, Field, Title, Stepper, PayButtons, NumInput } from "../ui/kit";

export function OrderCard({ o, d, onPaid }) {
  const toast = useToast();
  const [tip, setTip] = useState(false);
  const tot = orderTotal(o), tipAmt = tip ? Math.round(tot * 0.1) : 0;
  const undelivered = o.lines.filter((l) => l.kind !== "combo" && l.status !== "delivered").length;
  return (
    <div className={cx(card, "p-4", o.billRequested && "ring-2 ring-violet-500")}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <p className="font-display text-xl font-semibold">{orderLabel(o)}</p>
          <p className="text-xs text-stone-500">{o.waiter} · hace {ago(o.createdAt)}{o.billRequested && <span className="ml-2 text-violet-700 font-bold">CUENTA PEDIDA</span>}</p>
        </div>
        <p className="font-display text-2xl font-semibold">{money(tot)}</p>
      </div>
      <ul className="text-sm text-stone-600 mb-3 border-y border-stone-100 py-2">
        {o.lines.filter((l) => l.price > 0).map((l) => <li key={l.id} className="flex justify-between"><span>{l.qty}× {l.name}</span><span>{money(l.price * l.qty)}</span></li>)}
      </ul>
      {undelivered > 0 && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mb-2">⚠ Quedan {undelivered} ítem(s) sin entregar</p>}
      <label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" checked={tip} onChange={(e) => setTip(e.target.checked)} />Propina sugerida 10% ({money(Math.round(tot * 0.1))})</label>
      <PayButtons onPay={(m) => { d({ type: "PAY", orderId: o.id, method: m, tip: tipAmt }); toast("Pago finalizado"); onPaid && onPaid(o.id); }} />
    </div>
  );
}

export function Caja({ s, d, session, me }) {
  const toast = useToast();
  const [tab, setTab] = useState("venta");
  const [given, setGiven] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [gross, setGross] = useState("");
  const [tare, setTare] = useState("");
  const canEditBuffet = !!(me && s.roles[me.roleId] && s.roles[me.roleId].locked); // administrador y propietaria
  const buffetOn = moduleOn(s.settings.modules, "buffet");
  const pricePerKg = (s.settings.buffet || {}).pricePerKg || 0;
  const kg = Math.max(0, (parseFloat(String(gross).replace(",", ".")) || 0) - (parseFloat(String(tare).replace(",", ".")) || 0));
  const buffetTotal = Math.round(kg * pricePerKg);
  const cart = s.carts.caja || {};
  const lines = buildLines(cart, s.menu, s.combos);
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const tiles = [
    ...s.menu.filter((m) => m.channels.includes("caja") && m.active).map((m) => ({ key: "i:" + m.id, name: m.name, price: m.price })),
    ...s.combos.filter((c) => c.channels.includes("caja") && c.active).map((c) => ({ key: "k:" + c.id, name: c.name, price: c.price, combo: true })),
  ];
  const open = s.orders.filter((o) => o.source === "mesa" && o.status === "open").sort((a, b) => (b.billRequested ? 1 : 0) - (a.billRequested ? 1 : 0));
  const today = s.orders.filter((o) => o.status === "paid" && (o.paidAt || 0) >= startOfDay(Date.now()));
  const byMethod = PAY.map((m) => ({ m, n: today.filter((o) => o.payMethod === m).length, v: today.filter((o) => o.payMethod === m).reduce((a, o) => a + orderTotal(o), 0) }));
  const change = parseFloat(given) - total;
  const entries = Object.entries(cart).map(([key, qty]) => ({ key, qty, name: key[0] === "i" ? (s.menu.find((m) => m.id === key.slice(2)) || {}).name : (s.combos.find((c) => c.id === key.slice(2)) || {}).name }));
  return (
    <div>
      <Title sub="Venta de mostrador y cobro de cuentas">Caja</Title>
      <div className="flex gap-2 mb-5 overflow-x-auto">
        {[["venta", "Venta rápida"], ...(buffetOn ? [["buffet", "Buffet por peso"]] : []), ["cuentas", `Cuentas de mesas (${open.length})`], ["cierre", "Cierre del día"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cx("px-4 py-2 rounded-full text-sm font-semibold shrink-0", tab === k ? "bg-stone-900 text-white" : "bg-white border border-stone-200 text-stone-600")}>{l}</button>
        ))}
      </div>

      {tab === "venta" && (
        <div className="grid lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 content-start">
          <ScanBox s={s} cart={cart} className="mb-3" onFound={(m) => d({ type: "CART_ADD", cart: "caja", key: "i:" + m.id })} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
            {tiles.map((t) => {
              const out = !canAdd(t.key, {}, s), qty = cart[t.key] || 0;
              return (
                <button key={t.key} disabled={out || !canAdd(t.key, cart, s)} onClick={() => d({ type: "CART_ADD", cart: "caja", key: t.key })}
                  className={cx("relative rounded-2xl p-4 text-left border-2 active:scale-95 transition disabled:opacity-40", t.combo ? "bg-orange-50 border-orange-300" : "bg-white border-stone-200")}>
                  {qty > 0 && <span className="absolute -top-2 -right-2 h-7 min-w-7 px-1 rounded-full bg-orange-500 text-white text-sm font-bold flex items-center justify-center">{qty}</span>}
                  <p className="font-semibold leading-tight">{t.name}</p>
                  <p className="text-sm text-stone-500 mt-1">{out ? "Sin stock" : money(t.price)}</p>
                </button>
              );
            })}
          </div>
          </div>
          <div className={cx(card, "lg:col-span-2 p-4 h-fit lg:sticky lg:top-6")}>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display text-lg font-semibold">Venta actual</h3>
              {entries.length > 0 && <button onClick={() => d({ type: "CART_CLEAR", cart: "caja" })} className="text-xs text-stone-500 underline">Vaciar</button>}
            </div>
            {entries.length === 0 && <p className="text-sm text-stone-400 py-6 text-center">Toca un producto para agregarlo.</p>}
            <div className="flex flex-col gap-2 mb-3">
              {entries.map((e) => (
                <div key={e.key} className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{e.name}</span>
                  <Stepper qty={e.qty} onDec={() => d({ type: "CART_DEC", cart: "caja", key: e.key })} onInc={() => d({ type: "CART_ADD", cart: "caja", key: e.key })} disInc={!canAdd(e.key, cart, s)} />
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 mb-3"><span className="font-semibold">Total</span><span className="font-display text-3xl font-semibold">{money(total)}</span></div>
            <Field label="Paga con (efectivo)"><input className={inp} type="number" inputMode="numeric" value={given} onChange={(e) => setGiven(e.target.value)} placeholder="Ej: 5000" /></Field>
            {given !== "" && total > 0 && <p className={cx("text-sm font-semibold mt-1 mb-2", change >= 0 ? "text-emerald-700" : "text-red-600")}>{change >= 0 ? `Vuelto: ${money(change)}` : `Faltan ${money(-change)}`}</p>}
            <div className="mt-3"><PayButtons disabled={!total} onPay={(m) => { const id = uid(); d({ type: "CAJA_SALE", id, method: m, cashier: session.name }); toast("Pago finalizado"); setReceipt(id); setGiven(""); }} /></div>
          </div>
        </div>
      )}

      {tab === "buffet" && buffetOn && (
        <div className="max-w-md">
          <div className={cx(card, "p-5")}>
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Precio por kilo</p>
            <p className="font-display text-3xl font-semibold mb-4">{money(pricePerKg)}<span className="text-base text-stone-400"> / kg</span></p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Field label="Peso en balanza (kg)"><input className={inp} inputMode="decimal" placeholder="0,000" value={gross} onChange={(e) => setGross(e.target.value)} /></Field>
              <Field label="Peso del plato (kg)"><input className={inp} inputMode="decimal" placeholder="0,000" value={tare} onChange={(e) => setTare(e.target.value)} /></Field>
            </div>
            <div className="rounded-xl bg-stone-900 text-white p-4 mb-4 text-center">
              <p className="text-xs text-stone-400">{num(kg, 3)} kg × {money(pricePerKg)}</p>
              <p className="font-display text-4xl font-semibold">{money(buffetTotal)}</p>
            </div>
            <PayButtons disabled={!(buffetTotal > 0)} onPay={(m) => { const id = uid(); d({ type: "BUFFET_SALE", id, kg, price: pricePerKg, method: m, cashier: session.name }); toast("Pago finalizado"); setReceipt(id); setGross(""); setTare(""); }} />
            {canEditBuffet && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <Field label="Cambiar precio por kilo"><NumInput value={pricePerKg} onCommit={(n) => d({ type: "SETTINGS", patch: { buffet: { ...(s.settings.buffet || {}), pricePerKg: Math.max(0, Math.round(n)) } } })} /></Field>
              </div>
            )}
            <p className="text-[11px] text-stone-400 mt-3">Por ahora el peso se escribe a mano. La conexión directa con la balanza se agrega cuando sepamos su modelo.</p>
          </div>
        </div>
      )}

      {tab === "cuentas" && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {open.length === 0 && <p className="text-stone-400">No hay mesas con cuenta abierta.</p>}
          {open.map((o) => <OrderCard key={o.id} o={o} d={d} onPaid={setReceipt} />)}
        </div>
      )}

      {receipt && <ReceiptModal orderId={receipt} onClose={() => setReceipt(null)} />}
      {tab === "cierre" && (
        <div className="max-w-xl">
          <div className="grid grid-cols-3 gap-3 mb-4">
            {byMethod.map((x) => <div key={x.m} className={cx(card, "p-4")}><p className="text-xs text-stone-500">{x.m}</p><p className="font-display text-2xl font-semibold">{money(x.v)}</p><p className="text-xs text-stone-400">{x.n} venta(s)</p></div>)}
          </div>
          <div className="rounded-2xl bg-stone-900 text-white p-5 flex justify-between items-center">
            <span>Total cobrado hoy</span><span className="font-display text-3xl font-semibold">{money(byMethod.reduce((a, x) => a + x.v, 0))}</span>
          </div>
          <p className="text-xs text-stone-500 mt-3">Propinas de hoy (no son venta): {money(today.reduce((a, o) => a + (o.tip || 0), 0))}</p>
        </div>
      )}
    </div>
  );
}
