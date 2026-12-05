import { useEffect, useRef, useState } from "react";
import { canAdd } from "../lib/logic";
import { useToast } from "../ui/Toast";
import { cx } from "../lib/format";

// Campo para lector de código de barras USB/Bluetooth: el lector "teclea" el código y envía Enter.
export const hasBarcodes = (s) => s.menu.some((m) => (m.barcode || "").trim());

export default function ScanBox({ s, cart, onFound, className }) {
  const toast = useToast();
  const [v, setV] = useState("");
  const [last, setLast] = useState(null);
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.focus(); }, []);

  const submit = () => {
    const code = v.trim();
    setV("");
    if (!code) return;
    const m = s.menu.find((x) => (x.barcode || "").trim() === code);
    if (!m) { setLast({ ok: false, text: `Código ${code} no está registrado` }); toast(`Código ${code} no registrado`); return; }
    if (!m.active) { setLast({ ok: false, text: `${m.name}: no disponible` }); toast(`${m.name} no está disponible`); return; }
    if (!canAdd("i:" + m.id, cart || {}, s)) { setLast({ ok: false, text: `${m.name}: sin stock` }); toast(`${m.name}: sin stock`); return; }
    onFound(m);
    setLast({ ok: true, text: `Agregado: ${m.name}` });
  };

  return (
    <div className={cx("rounded-2xl border-2 border-dashed border-stone-300 bg-white px-4 py-3", className)}>
      <label className="text-xs font-bold uppercase tracking-wide text-stone-500" htmlFor="scan-input">Código de barras</label>
      <input
        id="scan-input" ref={ref} value={v} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        inputMode="numeric" autoComplete="off" placeholder="Escanea el producto (o escribe el código y Enter)"
        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base font-mono focus:outline-none focus:ring-2 focus:ring-orange-400"
      />
      {last && <p role="status" className={cx("mt-1.5 text-sm font-semibold", last.ok ? "text-emerald-700" : "text-red-600")}>{last.text}</p>}
    </div>
  );
}
