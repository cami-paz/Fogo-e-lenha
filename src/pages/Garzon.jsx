import { OrderItems } from "../components/Cancel";
import ScanBox, { hasBarcodes } from "../components/ScanBox";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { useToast } from "../ui/Toast";
import { Confirm, Icon, Modal, PayButtons, Stepper } from "../ui/kit";
import { ReceiptModal } from "../components/Receipt";
import { ago, cx, money } from "../lib/format";
import { nfcSupported, scanTables } from "../lib/nfc";
import { buildLines, canAdd, groupOf, invOn, kitchenOf, mainOf, orderLabel, orderTotal, spareQty, unitsLeft, zoneOf } from "../lib/logic";

const openOf = (s, t) => s.orders.find((o) => o.source === "mesa" && o.table === t && o.status === "open");
const pending = (o) => o.lines.filter((l) => l.kind !== "combo" && l.status !== "delivered");
const readyOf = (o) => pending(o).filter((l) => l.status === "ready");
const STAT = { queued: "En cola", preparing: "Preparando", ready: "¡Listo!" };

/* ---------- cuenta: cualquier garzón puede ver el total y registrar el pago ---------- */
function CuentaModal({ order, label, onClose, onPaid }) {
  const { d } = useStore();
  const [tip, setTip] = useState(false);
  const [split, setSplit] = useState(1);
  const tot = orderTotal(order), tipAmt = tip ? Math.round(tot * 0.1) : 0, pay = tot + tipAmt;
  const und = pending(order).length;
  return (
    <Modal title={`Cuenta · ${label}`} onClose={onClose}>
      <p className="text-center text-xs font-bold uppercase tracking-wide text-stone-500">Total a cobrar</p>
      <p className="text-center font-display text-5xl font-semibold mt-1">{money(pay)}</p>
      {tip && <p className="text-center text-sm text-stone-500">{money(tot)} + propina {money(tipAmt)}</p>}
      <ul className="text-sm text-stone-700 my-4 border-y border-stone-100 py-2 max-h-48 overflow-y-auto">
        {order.lines.filter((l) => l.price > 0).map((l) => <li key={l.id} className="flex justify-between gap-2 py-0.5"><span>{l.unit === "kg" ? `${l.name} ${l.qty} kg` : `${l.qty}× ${l.name}`}</span><span>{money(l.price * l.qty)}</span></li>)}
      </ul>
      <label className="flex items-center gap-2 text-sm mb-3"><input type="checkbox" className="h-4 w-4 accent-orange-500" checked={tip} onChange={(e) => setTip(e.target.checked)} />Propina sugerida 10% ({money(Math.round(tot * 0.1))})</label>
      <div className="flex items-center justify-between rounded-xl bg-stone-50 border border-stone-200 px-3 py-2 mb-3">
        <span className="text-sm font-semibold">Dividir entre{split > 1 && <span className="font-normal text-stone-500"> · {money(Math.ceil(pay / split))} c/u</span>}</span>
        <Stepper qty={split} onDec={() => setSplit(Math.max(1, split - 1))} onInc={() => setSplit(split + 1)} />
      </div>
      {und > 0 && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5 mb-3">⚠ Quedan {und} ítem(s) sin entregar</p>}
      <p className="text-xs text-stone-500 mb-2">Escribe este monto en la máquina de tarjetas o cobra en efectivo, y registra el medio de pago:</p>
      <PayButtons onPay={(m) => { d({ type: "PAY", orderId: order.id, method: m, tip: tipAmt }); onPaid(order.id); }} />
    </Modal>
  );
}

/* ---------- layout con barra inferior ---------- */
export function GarzonLayout() {
  const { s, views } = useStore();
  const loc = useLocation();
  const compact = views.length === 1;
  const inMesa = /^\/mesa\//.test(loc.pathname);
  const ready = s.orders.filter((o) => o.status === "open" && o.source === "mesa").reduce((a, o) => a + readyOf(o).length, 0);
  const tab = (to, icon, label, badge) => {
    const on = loc.pathname === to;
    return (
      <Link to={to} className={cx("flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold relative", on ? "text-orange-600" : "text-stone-500")}>
        <Icon n={icon} className="w-5 h-5" />{label}
        {badge > 0 && <span className="absolute top-1.5 left-1/2 ml-2 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] grid place-items-center animate-ring">{badge}</span>}
      </Link>
    );
  };
  return (
    <div className={cx(!inMesa && "pb-20")}>
      <Outlet />
      {!inMesa && (
        <nav className={cx("no-print fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 pb-[env(safe-area-inset-bottom)]", !compact && "md:left-64")}>
          <div className="max-w-md mx-auto flex">{tab("/mesas", "grid", "Mesas")}{tab("/listos", "bell", "Listos", ready)}</div>
        </nav>
      )}
    </div>
  );
}

/* ---------- ficha de mesa (anillo de estado) ---------- */
export function TableToken({ n, o, main, group, picked, joinMode, onPick }) {
  const ready = o ? readyOf(o).length : 0;
  const sec = main && main !== n;
  const state = sec ? "unida" : !o ? "libre" : ready ? "listo" : o.billRequested ? "cuenta" : "ocupada";
  const style = {
    libre: "bg-white border-stone-200 text-stone-900", ocupada: "bg-orange-50 border-orange-400", listo: "bg-emerald-50 border-emerald-500 animate-ring",
    cuenta: "bg-violet-50 border-violet-500", unida: "bg-stone-200/70 border-dashed border-stone-400 text-stone-500",
  }[state];
  const sub = { libre: "Libre", ocupada: money(o && orderTotal(o)), listo: `${ready} listo${ready > 1 ? "s" : ""}`, cuenta: "Cuenta", unida: `↳ Mesa ${main}` }[state];
  const cls = cx("relative aspect-square rounded-2xl border-2 flex flex-col items-center justify-center active:scale-95 transition", style, picked && "ring-4 ring-sky-500 border-sky-500");
  const inner = (
    <>
      {group && group.length > 1 && !sec && <span className="absolute top-1.5 inset-x-1.5 text-center text-[10px] font-bold text-sky-700 bg-sky-100 rounded-full truncate">{group.join("+")}</span>}
      {picked && <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-sky-500 grid place-items-center"><Icon n="check" className="w-3 h-3 text-white" /></span>}
      <span className="font-display text-3xl font-semibold leading-none">{n}</span>
      <span className="text-[11px] text-stone-500 mt-1">{sub}</span>
    </>
  );
  return joinMode
    ? <button onClick={onPick} disabled={sec} aria-label={`Elegir mesa ${n}`} className={cx(cls, sec && "opacity-40")}>{inner}</button>
    : <Link to={`/mesa/${n}`} aria-label={`Mesa ${n} ${state}`} className={cls}>{inner}</Link>;
}

/* ---------- /mesas ---------- */
export function Mesas() {
  const { s, d } = useStore();
  const toast = useToast();
  const [q, setQ] = useSearchParams();
  const pre = Number(q.get("juntar"));
  const [f, setF] = useState("todas");
  const [joinMode, setJoinMode] = useState(!!pre);
  const [sel, setSel] = useState(pre && s.tables.includes(pre) ? [pre] : []);
  const items = s.tables.map((n) => ({ n, o: openOf(s, mainOf(s, n)), main: s.joins[n] }));
  const list = items.filter(({ o, main }) => f === "todas" || (f === "libres" ? !o && !main : !!o));
  const counts = { todas: items.length, libres: items.filter((x) => !x.o && !x.main).length, ocupadas: items.filter((x) => x.o).length };
  const toggle = (n) => setSel((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]));
  const [scanning, setScanning] = useState(false);
  const ctl = useRef(null);
  const stopScan = () => { if (ctl.current) ctl.current.abort(); ctl.current = null; setScanning(false); };
  useEffect(() => () => { if (ctl.current) ctl.current.abort(); }, []);
  const tablesRef = useRef(s); tablesRef.current = s;
  const startScan = async () => {
    try {
      const c = new AbortController(); ctl.current = c; setScanning(true);
      await scanTables({
        signal: c.signal,
        onTable: (n0) => {
          const cur = tablesRef.current;
          if (!cur.tables.includes(n0)) { toast(`Tag de Mesa ${n0}: esa mesa no existe`); return; }
          const n = mainOf(cur, n0); // si la mesa ya está unida, se usa su principal
          setSel((x) => (x.includes(n) ? x : [...x, n]));
          toast(n === n0 ? `Mesa ${n} agregada` : `Mesa ${n0} ya está unida a la ${n}: se agregó la ${n}`);
        },
        onUnknown: () => toast("Ese tag no es de una mesa"),
      });
    } catch (e) {
      ctl.current = null; setScanning(false);
      toast(e && e.name === "NotAllowedError" ? "Permite el NFC para el sitio y vuelve a intentar" : "No se pudo activar el NFC en este celular");
    }
  };
  const exit = () => { stopScan(); setJoinMode(false); setSel([]); if (q.get("juntar")) setQ({}, { replace: true }); };
  // la mesa principal: la que ya es grupo > la que tiene pedido > la menor
  const mainPick = [...sel].sort((a, b) => (groupOf(s, b).length > 1) - (groupOf(s, a).length > 1) || (!!openOf(s, b)) - (!!openOf(s, a)) || a - b)[0];
  const doJoin = () => {
    d({ type: "JOIN", main: mainPick, others: sel.filter((n) => n !== mainPick) });
    toast(`Mesas unidas en la Mesa ${mainPick}`);
    exit();
  };
  return (
    <div className={cx("p-4", joinMode && "pb-44")}>
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-display text-2xl font-semibold">{joinMode ? "Juntar mesas" : "Mesas"}</h1>
        {joinMode
          ? <button onClick={exit} className="text-sm font-semibold text-stone-500 px-3 py-1.5">Cancelar</button>
          : <button onClick={() => setJoinMode(true)} className="text-sm font-semibold rounded-full border border-stone-300 bg-white px-3.5 py-1.5">Juntar mesas</button>}
      </div>
      {joinMode ? (
        <div className="mb-4 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2.5">
          <p className="text-sm text-stone-600">Toca las mesas que se juntaron <b>o acerca el celular al tag NFC de cada mesa</b>. Tendrán <b>un solo menú, un solo pedido y una sola cuenta</b>.</p>
          {nfcSupported()
            ? <button onClick={scanning ? stopScan : startScan} aria-pressed={scanning} className={cx("mt-2.5 w-full rounded-xl py-3 text-sm font-bold border-2", scanning ? "bg-sky-600 border-sky-600 text-white" : "bg-white border-sky-400 text-sky-800")}>{scanning ? "Escuchando… acerca el celular al tag (toca para parar)" : "Escanear tags NFC"}</button>
            : <p className="mt-2 text-xs text-stone-500">Este navegador no lee NFC (hace falta Chrome en un celular Android). Elige las mesas en pantalla.</p>}
        </div>
      ) : (
        <div className="flex gap-2 mb-4">
          {["todas", "libres", "ocupadas"].map((k) => (
            <button key={k} onClick={() => setF(k)} className={cx("px-3.5 py-1.5 rounded-full text-sm font-semibold border capitalize", f === k ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-600 border-stone-200")}>{k} · {counts[k]}</button>
          ))}
        </div>
      )}
      {s.zones.map((z) => {
        const zl = (joinMode ? items : list).filter((it) => zoneOf(s, it.n).id === z.id);
        if (!zl.length) return null;
        return (
          <section key={z.id} className="mb-5">
            {s.zones.length > 1 && <h2 className="text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">{z.name}</h2>}
            <div className="grid grid-cols-3 gap-3">
              {zl.map(({ n, o, main }) => <TableToken key={n} n={n} o={o} main={main} group={groupOf(s, n)} joinMode={joinMode} picked={sel.includes(n)} onPick={() => toggle(n)} />)}
            </div>
          </section>
        );
      })}
      {!joinMode && list.length === 0 && <p className="text-center text-sm text-stone-400 py-10">Sin mesas en este filtro.</p>}
      {!joinMode && (
        <>
          <div className="flex gap-4 mt-5 text-[11px] text-stone-500 flex-wrap">
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-orange-400" />Ocupada</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Pedido listo</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-violet-600" />Cuenta pedida</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-sky-500" />Mesas unidas</span>
          </div>
          <div className="mt-5 rounded-2xl bg-stone-900 text-stone-300 p-4 flex gap-3 text-sm">
            <Icon n="nfc" className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <p>Acerca tu celular a la etiqueta NFC de la mesa y se abre su pedido directo. Si la mesa está unida a otra, te lleva a la principal.</p>
          </div>
        </>
      )}
      {joinMode && (
        <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto bg-stone-900 px-4 pt-3 pb-5 rounded-t-3xl shadow-2xl">
            <p className="text-white text-sm mb-2">{sel.length < 2 ? "Elige al menos 2 mesas" : `Se unen: ${[...sel].sort((a, b) => a - b).join(" + ")} → principal Mesa ${mainPick}`}</p>
            <button disabled={sel.length < 2} onClick={doJoin} className="w-full bg-orange-500 disabled:opacity-40 text-white font-bold rounded-2xl py-4">Juntar mesas</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- /listos ---------- */
export function Listos() {
  const { s, d } = useStore();
  const toast = useToast();
  const groups = s.orders.filter((o) => o.status === "open" && o.source === "mesa" && readyOf(o).length);
  return (
    <div className="p-4">
      <h1 className="font-display text-2xl font-semibold mb-3">Listos para llevar</h1>
      {groups.length === 0 && (
        <div className="text-center py-16 text-stone-400"><Icon n="bell" className="w-10 h-10 mx-auto mb-3" /><p className="text-sm">Nada listo por ahora.</p></div>
      )}
      <div className="flex flex-col gap-3">
        {groups.map((o) => (
          <div key={o.id} className="bg-white rounded-2xl border-2 border-emerald-500 p-4">
            <div className="flex items-center justify-between mb-2">
              <Link to={`/mesa/${o.table}`} className="font-display text-xl font-semibold">{orderLabel(o)}</Link>
              <button onClick={() => { readyOf(o).forEach((l) => d({ type: "LINE_DELIVER", lineId: l.id })); toast(`${orderLabel(o)}: entregado`); }} className="text-xs font-bold rounded-full bg-emerald-600 text-white px-3 py-1.5">Entregar todo</button>
            </div>
            {readyOf(o).map((l) => (
              <div key={l.id} className="flex items-center justify-between py-1.5 border-t border-stone-100 text-sm">
                <span>{l.qty}× {l.name}{l.note && <span className="text-stone-400"> · {l.note}</span>}</span>
                <button onClick={() => d({ type: "LINE_DELIVER", lineId: l.id })} className="text-emerald-700 font-semibold">Entregar</button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- /mesa/:n ---------- */
export function Mesa() {
  const { n: raw } = useParams();
  const n = Number(raw);
  const { s, d, session, views } = useStore();
  const toast = useToast();
  const nav = useNavigate();
  const top = views.length === 1 ? "top-14" : "top-14 md:top-0";
  const top2 = views.length === 1 ? "top-[6.75rem]" : "top-[6.75rem] md:top-[3.25rem]";
  const [cat, setCat] = useState(null);
  const [q, setQ] = useState("");
  const [review, setReview] = useState(false);
  const [dup, setDup] = useState(null);
  const [unjoin, setUnjoin] = useState(false);
  const [cuenta, setCuenta] = useState(false);
  const [paidId, setPaidId] = useState(null);
  const [guests, setGuests] = useState(null);
  const loc = useLocation();

  if (!Number.isInteger(n) || !s.tables.includes(n)) {
    return (
      <div className="p-6 text-center py-16">
        <p className="font-display text-xl font-semibold">La mesa {raw} no existe</p>
        <p className="text-sm text-stone-500 mt-1 mb-5">Revisa la etiqueta o pídele al administrador que la cree.</p>
        <Link to="/mesas" className="inline-block rounded-xl px-4 py-2.5 text-sm font-semibold bg-stone-900 text-white">Ver mesas</Link>
      </div>
    );
  }
  if (s.joins[n]) return <Navigate to={`/mesa/${s.joins[n]}`} replace state={{ from: n }} />;
  const group = groupOf(s, n), gLabel = group.length > 1 ? `Mesas ${group.join("+")}` : `Mesa ${n}`;
  const order = openOf(s, n), cartKey = "mesa:" + n, cart = s.carts[cartKey] || {}, notes = s.notes[cartKey] || {};
  const cats = [...new Set(s.menu.filter((m) => m.channels.includes("mesa")).map((m) => m.category))];
  const tabs = [...(s.combos.some((c) => c.channels.includes("mesa")) ? ["Combos"] : []), ...cats];
  const cur = tabs.includes(cat) ? cat : tabs[0];
  const term = q.trim().toLowerCase();
  const all = [
    ...s.combos.filter((c) => c.channels.includes("mesa")).map((c) => ({ cat: "Combos", key: "k:" + c.id, name: c.name, price: c.price, active: c.active, sub: c.items.map((x) => `${x.qty}× ${(s.menu.find((m) => m.id === x.menu) || {}).name}`).join(" + ") })),
    ...s.menu.filter((m) => m.channels.includes("mesa")).map((m) => ({ cat: m.category, key: "i:" + m.id, name: m.name, price: m.price, active: m.active, left: invOn(s) ? unitsLeft(m, s.ingredients) : undefined, spare: spareQty(s, m.id, m.station, (order && order.kitchen) || kitchenOf(s, n)) })),
  ];
  const rows = term ? all.filter((x) => x.name.toLowerCase().includes(term)) : all.filter((x) => x.cat === cur);
  const cLines = buildLines(cart, s.menu, s.combos);
  const cCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cTotal = cLines.reduce((a, l) => a + l.price * l.qty, 0);
  const ready = order ? readyOf(order) : [];
  const wip = order ? pending(order).filter((l) => l.status !== "ready") : [];
  const done = order ? order.lines.filter((l) => l.kind !== "combo" && l.status === "delivered" && l.price > 0) : [];
  const nameOf = (k) => (k.startsWith("k:") ? (s.combos.find((c) => c.id === k.slice(2)) || {}).name : (s.menu.find((m) => m.id === k.slice(2)) || {}).name) || k;
  const priceOf = (k) => (k.startsWith("k:") ? (s.combos.find((c) => c.id === k.slice(2)) || {}).price : (s.menu.find((m) => m.id === k.slice(2)) || {}).price) || 0;
  const status = !order ? "Libre" : ready.length ? "Pedido listo" : order.billRequested ? "Cuenta pedida" : "Ocupada";

  const tryAdd = (x) => {
    const id = x.key.startsWith("i:") ? x.key.slice(2) : null;
    const hit = id && order && order.lines.find((l) => l.menuId === id && l.kind !== "combo" && l.status !== "delivered" && Date.now() - (l.at || 0) < 5 * 60000);
    if (hit) setDup({ x, hit });
    else d({ type: "CART_ADD", cart: cartKey, key: x.key });
  };
  const send = () => {
    d({ type: "SEND_TABLE", table: n, waiter: session.name, guests: guests ?? (order && order.guests) ?? 2 });
    setGuests(null);
    setReview(false);
    toast(`Pedido enviado · ${gLabel}`);
  };

  return (
    <div className={cx(cCount > 0 ? "pb-40" : "pb-10")}>
      <div className={cx("sticky z-20", top) + " bg-stone-800 text-white px-3 py-2.5 flex items-center gap-2"}>
        <button onClick={() => nav("/mesas")} aria-label="Volver a mesas" className="h-9 w-9 grid place-items-center rounded-full hover:bg-white/10"><Icon n="chevL" /></button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-xl font-semibold leading-none">{gLabel}</h1>
          <p className="text-[11px] text-stone-400 mt-0.5">{status} · {zoneOf(s, n).name}</p>
        </div>
        <span className="font-display font-semibold">{order ? money(orderTotal(order)) : ""}</span>
      </div>

      {loc.state && loc.state.from && <p className="mx-4 mt-3 text-xs rounded-lg bg-sky-50 border border-sky-200 text-sky-800 px-3 py-2">La Mesa {loc.state.from} está unida a la Mesa {n}: el pedido y la cuenta van juntos.</p>}
      <div className="px-4 pt-3 flex gap-2">
        {group.length > 1
          ? <button onClick={() => setUnjoin(true)} className="text-xs font-semibold rounded-full border border-sky-300 bg-sky-50 text-sky-800 px-3 py-1.5">Separar mesas</button>
          : <Link to={`/mesas?juntar=${n}`} className="text-xs font-semibold rounded-full border border-stone-300 bg-white px-3 py-1.5">+ Juntar con otra mesa</Link>}
        {order && order.guests > 0 && <span className="text-xs font-semibold rounded-full bg-white border border-stone-200 px-3 py-1.5 text-stone-600">{order.guests} comensales</span>}
      </div>

      {order && (
        <div className="px-4 pt-3">
          <div className={cx("rounded-2xl p-3 flex items-center justify-between gap-3", order.billRequested ? "bg-violet-600 text-white" : "bg-white border border-stone-200")}>
            <div>
              <p className={cx("text-xs font-bold uppercase tracking-wide", order.billRequested ? "text-violet-100" : "text-stone-500")}>{order.billRequested ? "Cuenta pedida" : "Cuenta"}</p>
              <p className="font-display text-2xl font-semibold leading-tight">{money(orderTotal(order))}</p>
            </div>
            <div className="flex gap-2">
              {!order.billRequested && <button onClick={() => { d({ type: "BILL_REQUEST", orderId: order.id }); toast(`Cuenta pedida · ${gLabel}`); }} className="rounded-xl px-3 py-2.5 text-sm font-semibold bg-violet-100 text-violet-700">Pedir cuenta</button>}
              <button onClick={() => setCuenta(true)} className={cx("rounded-xl px-4 py-2.5 text-sm font-bold", order.billRequested ? "bg-white text-violet-700" : "bg-orange-500 text-white")}>Cobrar</button>
            </div>
          </div>
        </div>
      )}

      {ready.length > 0 && (
        <div className="m-4 mb-0 rounded-2xl bg-emerald-600 text-white p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold uppercase tracking-wide">Listo para llevar</p>
            <button onClick={() => { ready.forEach((l) => d({ type: "LINE_DELIVER", lineId: l.id })); toast("Entregado"); }} className="text-xs font-bold bg-white text-emerald-700 rounded-full px-3 py-1">Entregar todo</button>
          </div>
          {ready.map((l) => (
            <div key={l.id} className="flex items-center justify-between py-1.5 border-t border-white/20">
              <span className="text-sm font-semibold">{l.qty}× {l.name}</span>
              <button onClick={() => d({ type: "LINE_DELIVER", lineId: l.id })} className="bg-white/20 rounded-lg px-3 py-1.5 text-sm font-bold">Entregar</button>
            </div>
          ))}
        </div>
      )}

      {order && (
        <div className="p-4 pb-0">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">En preparación</p>
          </div>
          {wip.length === 0 && <p className="text-sm text-stone-400">Nada en preparación.</p>}
          <div className="flex flex-col gap-2">
            {wip.map((l) => (
              <div key={l.id} className="rounded-xl px-3 py-2.5 bg-white border border-stone-200">
                <p className="text-sm font-semibold">{l.qty}× {l.name}</p>
                <p className="text-[11px] text-stone-500">{l.combo ? `${l.combo} · ` : ""}{l.station} · {STAT[l.status]}{l.note ? ` · “${l.note}”` : ""}</p>
              </div>
            ))}
          </div>
          {done.length > 0 && (
            <details className="mt-3 bg-white rounded-xl border border-stone-200 px-3 py-2">
              <summary className="text-sm font-semibold cursor-pointer">Consumo entregado · {money(done.reduce((a, l) => a + l.price * l.qty, 0))}</summary>
              <ul className="mt-2 text-sm text-stone-600">{done.map((l) => <li key={l.id} className="flex justify-between"><span>{l.qty}× {l.name}</span><span>{money(l.price * l.qty)}</span></li>)}</ul>
            </details>
          )}
        </div>
      )}

      {order && <OrderItems s={s} d={d} order={order} by={session.name} label={gLabel} onOrderCancelled={() => nav("/mesas")} />}

      <div className={cx("px-4 pt-4 sticky bg-stone-100 pb-2 z-10", top2)}>
        <div className="relative mb-2">
          <Icon n="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en el menú" className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
        </div>
        {!term && (
          <div className="flex gap-2 overflow-x-auto">
            {tabs.map((c) => <button key={c} onClick={() => setCat(c)} className={cx("shrink-0 px-4 py-2 rounded-full text-sm font-semibold border", cur === c ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-600 border-stone-200")}>{c}</button>)}
          </div>
        )}
      </div>
      {hasBarcodes(s) && <div className="px-4 pb-2"><ScanBox s={s} cart={cart} onFound={(m) => tryAdd({ key: "i:" + m.id })} /></div>}
      <div className="px-4 flex flex-col gap-2">
        {rows.length === 0 && <p className="text-center text-sm text-stone-400 py-8">Sin resultados.</p>}
        {rows.map((x) => {
          const qty = cart[x.key] || 0;
          const out = !x.active || !canAdd(x.key, {}, s);
          if (out) return (
            <div key={x.key} className="rounded-2xl px-4 py-3.5 bg-stone-200/60 flex items-center justify-between opacity-70">
              <div><p className="font-semibold">{x.name}</p><p className="text-xs text-stone-500">Sin stock</p></div>
              <span className="text-[11px] font-bold text-orange-700 border border-orange-300 rounded-full px-2.5 py-1">AGOTADO</span>
            </div>
          );
          return (
            <div key={x.key} className="rounded-2xl px-4 py-3.5 bg-white border border-stone-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{x.name}</p>
                {x.sub && <p className="text-[11px] text-stone-500 truncate">{x.sub}</p>}
                <p className="text-sm text-stone-500">{money(x.price)}{x.spare > 0 && <span className="text-emerald-700 font-semibold"> · hay {x.spare} preparado{x.spare > 1 ? "s" : ""} listo{x.spare > 1 ? "s" : ""}</span>}{x.left !== undefined && x.left <= 5 && <span className="text-orange-600 font-semibold"> · quedan {x.left}</span>}</p>
              </div>
              {qty === 0
                ? <button aria-label={`Agregar ${x.name}`} onClick={() => tryAdd(x)} className="h-11 w-11 rounded-full bg-stone-900 text-white text-2xl active:scale-90 shrink-0">+</button>
                : <Stepper qty={qty} onDec={() => d({ type: "CART_DEC", cart: cartKey, key: x.key })} onInc={() => d({ type: "CART_ADD", cart: cartKey, key: x.key })} disInc={!canAdd(x.key, cart, s)} />}
            </div>
          );
        })}
      </div>

      {cCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto bg-stone-900 px-4 pt-3 pb-5 rounded-t-3xl shadow-2xl">
            <div className="flex justify-between text-white mb-2"><span className="text-sm">{cCount} ítem(s) nuevos</span><span className="font-bold">{money(cTotal)}</span></div>
            <button onClick={() => setReview(true)} className="w-full bg-orange-500 active:bg-orange-600 text-white font-bold rounded-2xl py-4">Revisar y enviar</button>
          </div>
        </div>
      )}

      {cuenta && order && <CuentaModal order={order} label={gLabel} onClose={() => setCuenta(false)} onPaid={(id) => { setCuenta(false); setPaidId(id); toast("Pago finalizado"); }} />}
      {paidId && <ReceiptModal orderId={paidId} onClose={() => { setPaidId(null); nav("/mesas"); }} />}
      {dup && (
        <Modal title="¿Pedido nuevo o recordatorio?" onClose={() => setDup(null)}>
          <p className="text-sm text-stone-700 mb-4">{gLabel} pidió <b>{dup.hit.name}</b> hace {ago(dup.hit.at)}{dup.hit.status === "ready" ? " y ya está listo para llevar." : ` (${STAT[dup.hit.status].toLowerCase()}).`} ¿El cliente quiere otro o está preguntando por el anterior?</p>
          {dup.hit.status !== "ready" && (
            <button onClick={() => { d({ type: "NUDGE", orderId: order.id, menuId: dup.hit.menuId }); toast("Aviso enviado: apurar"); setDup(null); }} className="w-full bg-red-600 text-white font-bold rounded-2xl py-3.5 mb-2">⚡ Solo recordatorio · Apurar</button>
          )}
          <button onClick={() => { d({ type: "CART_ADD", cart: cartKey, key: dup.x.key }); setDup(null); }} className="w-full bg-stone-900 text-white font-bold rounded-2xl py-3.5">Es un pedido nuevo</button>
        </Modal>
      )}
      {unjoin && <Confirm title="Separar mesas" text={`El pedido y la cuenta quedan en la Mesa ${n}. Las otras mesas vuelven a estar libres.`} yes="Separar" onYes={() => { d({ type: "UNJOIN", n }); setUnjoin(false); toast("Mesas separadas"); }} onClose={() => setUnjoin(false)} />}
      {review && (
        <Modal title={`Pedido · ${gLabel}`} onClose={() => setReview(false)}>
          <div className="flex flex-col gap-3">
            {Object.keys(cart).map((k) => (
              <div key={k} className="rounded-xl border border-stone-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0"><p className="font-semibold truncate">{nameOf(k)}</p><p className="text-xs text-stone-500">{money(priceOf(k) * cart[k])}</p></div>
                  <Stepper qty={cart[k]} onDec={() => d({ type: "CART_DEC", cart: cartKey, key: k })} onInc={() => d({ type: "CART_ADD", cart: cartKey, key: k })} disInc={!canAdd(k, cart, s)} />
                </div>
                <input value={notes[k] || ""} onChange={(e) => d({ type: "CART_NOTE", cart: cartKey, key: k, text: e.target.value })} placeholder="Nota para cocina (ej. sin cebolla)" maxLength={60} className="mt-2 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-stone-50 border border-stone-200 px-3 py-2.5 mt-3">
            <span className="text-sm font-semibold">Comensales</span>
            <Stepper qty={guests ?? (order && order.guests) ?? 2} onDec={() => setGuests(Math.max(1, (guests ?? (order && order.guests) ?? 2) - 1))} onInc={() => setGuests((guests ?? (order && order.guests) ?? 2) + 1)} />
          </div>
          <div className="flex justify-between font-display text-lg font-semibold mt-4 mb-3"><span>Total nuevo</span><span>{money(cTotal)}</span></div>
          <button onClick={send} className="w-full bg-orange-500 text-white font-bold rounded-2xl py-4">Enviar a cocina / bar</button>
          <button onClick={() => { d({ type: "CART_CLEAR", cart: cartKey }); setReview(false); }} className="w-full mt-2 text-sm text-stone-500 py-2">Vaciar pedido</button>
        </Modal>
      )}
    </div>
  );
}
