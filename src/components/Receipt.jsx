import { createPortal } from "react-dom";
import { useStore } from "../lib/store";
import { Icon, Modal } from "../ui/kit";
import { money, num, fmtDate } from "../lib/format";
import { orderLabel, orderTotal } from "../lib/logic";

const Row = ({ a, b, bold }) => <div className={"flex justify-between gap-2 " + (bold ? "font-bold text-base" : "")}><span>{a}</span><span className="shrink-0">{b}</span></div>;

export function Receipt({ o, business }) {
  const total = orderTotal(o), tip = o.tip || 0;
  return (
    <div className="font-mono text-[12px] leading-snug text-black w-full max-w-[300px] mx-auto">
      <p className="text-center font-bold text-base">{business}</p>
      <p className="text-center">Comprobante de pago</p>
      <p className="text-center text-[11px]">{fmtDate(o.paidAt || o.createdAt)}</p>
      <hr className="border-dashed border-black my-2" />
      <p>{orderLabel(o)}{o.waiter ? ` · ${o.waiter}` : ""}{o.guests ? ` · ${o.guests} pers.` : ""}</p>
      <hr className="border-dashed border-black my-2" />
      <div className="flex flex-col gap-1">
        {o.lines.filter((l) => l.price > 0).map((l) => (
          <div key={l.id}>
            <Row a={l.unit === "kg" ? l.name : `${l.qty}× ${l.name}`} b={money(l.price * l.qty)} />
            {l.unit === "kg" && <p className="pl-2 text-[11px]">{num(l.qty, 3)} kg × {money(l.price)}/kg</p>}
          </div>
        ))}
      </div>
      <hr className="border-dashed border-black my-2" />
      <Row a="Subtotal" b={money(total)} />
      {tip > 0 && <Row a="Propina" b={money(tip)} />}
      <Row a="TOTAL PAGADO" b={money(total + tip)} bold />
      <p className="mt-1">Medio de pago: {o.payMethod}</p>
      <hr className="border-dashed border-black my-2" />
      <p className="text-center">¡Gracias por su visita!</p>
      <p className="text-center text-[10px] mt-1">Comprobante interno. No es boleta ni factura tributaria.</p>
    </div>
  );
}

// "Pago finalizado" + comprobante imprimible. Lee el pedido ya pagado desde el estado.
export function ReceiptModal({ orderId, onClose }) {
  const { s } = useStore();
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return null;
  const business = s.settings.businessName || "Fogo e Leña";
  const root = typeof document !== "undefined" && document.getElementById("print-root");
  return (
    <Modal title="Pago finalizado" onClose={onClose}>
      <div className="flex flex-col items-center mb-4">
        <span className="h-14 w-14 rounded-full bg-emerald-100 grid place-items-center mb-2"><Icon n="check" className="w-7 h-7 text-emerald-600" /></span>
        <p className="font-display text-3xl font-semibold">{money(orderTotal(o) + (o.tip || 0))}</p>
        <p className="text-sm text-stone-500">{orderLabel(o)} · {o.payMethod}</p>
      </div>
      <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 mb-4"><Receipt o={o} business={business} /></div>
      <div className="flex gap-2">
        <button onClick={() => { try { window.print(); } catch (e) { /* sin impresión */ } }} className="flex-1 rounded-xl py-3 font-semibold border border-stone-300 bg-white">Imprimir</button>
        <button onClick={onClose} className="flex-1 rounded-xl py-3 font-semibold bg-orange-500 text-white">Listo</button>
      </div>
      {root && createPortal(<Receipt o={o} business={business} />, root)}
    </Modal>
  );
}
