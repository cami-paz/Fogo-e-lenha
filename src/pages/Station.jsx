import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { Icon } from "../ui/kit";
import { cx, minsSince, ago } from "../lib/format";
import { orderLabel, SPARE_MIN } from "../lib/logic";

function groupLines(orders, station, status, kitchen, dk) {
  const m = new Map();
  for (const o of orders) for (const l of o.lines) {
    if (l.station !== station || l.status !== status || !l.menuId || (o.kitchen || dk) !== kitchen) continue;
    let g = m.get(l.menuId);
    if (!g) { g = { menuId: l.menuId, name: l.name, qty: 0, refs: [], oldest: l.at || o.createdAt, nudged: false }; m.set(l.menuId, g); }
    g.qty += l.qty;
    g.refs.push({ lineId: l.id, label: orderLabel(o), qty: l.qty, combo: l.combo, note: l.note, nudged: !!l.nudgeAt });
    g.oldest = Math.min(g.oldest, l.at || o.createdAt);
    if (l.nudgeAt) g.nudged = true;
  }
  return [...m.values()].sort((a, b) => (b.nudged - a.nudged) || a.oldest - b.oldest);
}
function beep() {
  try {
    const c = new (window.AudioContext || window.webkitAudioContext)();
    const o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.15;
    o.start(); o.stop(c.currentTime + 0.18);
  } catch (e) { /* sin audio */ }
}
const COLS = [
  { st: "queued", label: "Por hacer", dot: "bg-amber-400", next: "preparing", cta: "Iniciar", cls: "bg-orange-500 hover:bg-orange-600" },
  { st: "preparing", label: "En preparación", dot: "bg-orange-500", next: "ready", cta: "Marcar listo", cls: "bg-emerald-600 hover:bg-emerald-700" },
  { st: "ready", label: "Listo para servir", dot: "bg-emerald-500", next: null },
];

export default function Station({ station }) {
  const { s, d, user: me } = useStore();
  const title = station === "cocina" ? "Cocina" : "Bar";
  const dk = (s.kitchens[0] || {}).id;
  // cada tablet se queda en su cocina (se recuerda en el dispositivo)
  const [kid, setKid] = useState(() => { try { const k = localStorage.getItem("cf-kitchen"); return s.kitchens.some((x) => x.id === k) ? k : dk; } catch (e) { return dk; } });
  const kitchen = s.kitchens.find((x) => x.id === kid) || s.kitchens[0];
  const pickKitchen = (id) => { setKid(id); try { localStorage.setItem("cf-kitchen", id); } catch (e) { /* ok */ } };
  const activeIn = (k) => ["queued", "preparing", "ready"].reduce((a, st) => a + groupLines(s.orders, station, st, k, dk).length, 0);
  const [tab, setTab] = useState("queued");
  const [sound, setSound] = useState(() => { try { return localStorage.getItem("cf-beep") === "1"; } catch (e) { return false; } });
  const queued = groupLines(s.orders, station, "queued", kitchen.id, dk).reduce((a, g) => a + g.refs.length, 0);
  const prev = useRef(queued);
  useEffect(() => { if (sound && queued > prev.current) beep(); prev.current = queued; }, [queued, sound]);
  const toggleSound = () => { const v = !sound; setSound(v); try { localStorage.setItem("cf-beep", v ? "1" : "0"); } catch (e) { /* ok */ } if (v) beep(); };
  const cancels = [];
  for (const o of s.orders) {
    if ((o.kitchen || dk) !== kitchen.id) continue;
    for (const c of o.cancelled || []) if (c.station === station && c.menuId && c.kind !== "combo" && Date.now() - (c.cancelledAt || 0) < 15 * 60000 && !c.ack) cancels.push({ o, c });
  }
  const spares = (s.spare || []).filter((x) => x.station === station && x.kitchen === kitchen.id && x.qty > 0 && Date.now() - x.at < SPARE_MIN * 60000);
  const total = COLS.reduce((a, c) => a + groupLines(s.orders, station, c.st, kitchen.id, dk).length, 0);

  return (
    <div className="text-stone-100">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div><h1 className="font-display text-3xl font-semibold">{title}{s.kitchens.length > 1 && <span className="text-stone-400 text-xl"> · {kitchen.name.replace(/^(Cocina|Bar) ?/i, "") || kitchen.name}</span>}</h1><p className="text-sm text-stone-400">{total === 0 ? "Sin pedidos activos" : `${total} lote(s) activos`}</p></div>
        <button onClick={toggleSound} aria-pressed={sound} className={cx("flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold border", sound ? "bg-orange-500 border-orange-500 text-white" : "border-stone-700 text-stone-300")}>
          <Icon n={sound ? "volume" : "volumeOff"} className="w-4 h-4" />{sound ? "Sonido" : "Silencio"}
        </button>
      </div>
      {s.kitchens.length > 1 && (
        <div className="flex gap-2 mb-4 overflow-x-auto">
          {s.kitchens.map((k) => (
            <button key={k.id} onClick={() => pickKitchen(k.id)} className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold border", k.id === kitchen.id ? "bg-orange-500 border-orange-500 text-white" : "border-stone-700 text-stone-300")}>
              {k.name}{activeIn(k.id) > 0 && <span className={cx("ml-2 rounded-full px-2 py-0.5 text-xs", k.id === kitchen.id ? "bg-white/25" : "bg-stone-700")}>{activeIn(k.id)}</span>}
            </button>
          ))}
        </div>
      )}
      {cancels.length > 0 && (
        <div className="mb-4 flex flex-col gap-2" role="alert">
          {cancels.map(({ o, c }) => (
            <div key={c.id} className="rounded-xl border-2 border-red-500 bg-red-950/60 px-4 py-3 flex items-center gap-3">
              <div className="flex-1">
                <p className="text-sm font-bold text-red-300 uppercase tracking-wide">Cancelado · {orderLabel(o)}</p>
                <p className="font-display text-lg font-semibold">{c.qty}× {c.name}</p>
                <p className="text-xs text-red-200/80">Entendido = no se hizo, se cierra · Preparado = ya estaba hecho, queda disponible para otro pedido. </p>
                <p className="text-xs text-red-200/80">{c.wasStatus === "queued" ? "Aún no iniciado: sáquelo de la lista." : "Ya estaba en preparación o listo."}{c.reason ? ` · ${c.reason}` : ""}</p>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <button onClick={() => d({ type: "CANCEL_ACK", orderId: o.id, cancelId: c.id, spare: true, by: me && me.name })} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2.5">Preparado</button>
                <button onClick={() => d({ type: "CANCEL_ACK", orderId: o.id, cancelId: c.id, spare: false, by: me && me.name })} className="rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold px-4 py-2.5">Entendido</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {spares.length > 0 && (
        <div className="mb-4 rounded-xl border border-emerald-600/60 bg-emerald-950/40 px-4 py-3">
          <p className="text-sm font-bold text-emerald-300 uppercase tracking-wide mb-2">Preparados disponibles · salen solos si piden lo mismo ({SPARE_MIN} min)</p>
          <div className="flex flex-wrap gap-2">
            {spares.map((x) => (
              <span key={x.id} className="inline-flex items-center gap-2 rounded-full bg-emerald-900/60 border border-emerald-700 pl-3 pr-1 py-1 text-sm font-semibold">
                {x.qty}× {x.name} <span className="text-emerald-300/70 text-xs font-normal">{ago(x.at)}</span>
                <button onClick={() => d({ type: "SPARE_DROP", id: x.id })} aria-label={`Descartar ${x.name}`} className="h-6 w-6 rounded-full bg-emerald-950 text-emerald-200 text-xs">×</button>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="lg:hidden flex gap-1 p-1 rounded-xl bg-stone-900 border border-stone-800 mb-4">
        {COLS.map((c) => (
          <button key={c.st} onClick={() => setTab(c.st)} className={cx("flex-1 rounded-lg py-2 text-xs font-semibold", tab === c.st ? "bg-stone-700 text-white" : "text-stone-400")}>
            {c.label.split(" ")[0] === "Por" ? "Por hacer" : c.st === "preparing" ? "Preparando" : "Listos"} · {groupLines(s.orders, station, c.st, kitchen.id, dk).length}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        {COLS.map((c) => {
          const groups = groupLines(s.orders, station, c.st, kitchen.id, dk);
          return (
            <div key={c.st} className={cx("bg-stone-900 rounded-2xl border border-stone-800 flex-col min-h-[200px]", tab === c.st ? "flex" : "hidden lg:flex")}>
              <div className="px-4 py-3 border-b border-stone-800 flex items-center gap-2">
                <i className={cx("h-2.5 w-2.5 rounded-full", c.dot)} /><h2 className="font-display text-lg font-semibold">{c.label}</h2>
                <span className="ml-auto text-sm text-stone-500">{groups.length}</span>
              </div>
              <div className="p-3 flex flex-col gap-3">
                {groups.length === 0 && <p className="text-center text-sm text-stone-600 py-6">—</p>}
                {groups.map((g) => {
                  const m = minsSince(g.oldest);
                  const lvl = c.st === "ready" ? 0 : g.nudged || m >= 10 ? 2 : m >= 5 ? 1 : 0;
                  const notes = g.refs.filter((r) => r.note);
                  return (
                    <div key={g.menuId} className={cx("rounded-xl p-3 border", lvl === 2 ? "bg-red-950/50 border-red-600" : lvl === 1 ? "bg-amber-950/40 border-amber-600" : "bg-stone-800 border-stone-700")}>
                      <div className="flex justify-between items-start gap-2">
                        <div><p className="font-display text-xl font-semibold">{g.qty}× {g.name}</p>{g.nudged && c.st !== "ready" && <span className="inline-block mt-1 text-[11px] font-bold uppercase tracking-wide bg-red-600 text-white rounded px-1.5 py-0.5 animate-pulse">⚡ Apurar</span>}</div>
                        <span className={cx("text-xs shrink-0 font-semibold", lvl === 2 ? "text-red-400" : lvl === 1 ? "text-amber-400" : "text-stone-500")}>{ago(g.oldest)}</span>
                      </div>
                      {c.st !== "ready" ? (
                        <>
                          <div className="flex flex-wrap gap-1.5 my-2">
                            {g.refs.map((r) => <span key={r.lineId} className="text-[11px] bg-stone-700 rounded-full px-2 py-0.5">{r.label}{r.qty > 1 ? ` ×${r.qty}` : ""}{r.combo ? " (combo)" : ""}</span>)}
                          </div>
                          {notes.length > 0 && (
                            <div className="mb-2 flex flex-col gap-1">
                              {notes.map((r) => <p key={r.lineId} className="text-xs rounded-md bg-yellow-400/15 text-yellow-200 px-2 py-1"><b>{r.label}:</b> {r.note}</p>)}
                            </div>
                          )}
                          <button onClick={() => d({ type: "LINE_SET", station, kitchen: kitchen.id, menuId: g.menuId, from: c.st, to: c.next })} className={cx("w-full rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-white", c.cls)}>{c.cta}</button>
                        </>
                      ) : (
                        <div className="flex flex-col gap-1.5 mt-2">
                          {g.refs.map((r) => (
                            <button key={r.lineId} onClick={() => d({ type: "LINE_DELIVER", lineId: r.lineId })} className="flex justify-between items-center bg-stone-700 hover:bg-stone-600 rounded-lg px-3 py-2.5 text-sm">
                              <span>{r.label} · {r.qty}×</span><span className="text-emerald-400 text-xs font-semibold">Entregado</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
