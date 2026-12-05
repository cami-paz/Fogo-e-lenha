import { useEffect, useRef, useState } from "react";
import { canAdd } from "../lib/logic";
import { useToast } from "../ui/Toast";
import { cx } from "../lib/format";
import CameraScan, { cameraPossible } from "./CameraScan";

// Campo para lector de código de barras USB/Bluetooth: el lector "teclea" el código y envía Enter.
// UPC-A (12) y EAN-13 con cero inicial son el mismo producto: se comparan sin ceros a la izquierda
const norm = (c) => String(c || "").trim().replace(/^0+/, "");
export const hasBarcodes = (s) => s.menu.some((m) => (m.barcode || "").trim());

export default function ScanBox({ s, cart, onFound, className }) {
  const toast = useToast();
  const [v, setV] = useState("");
  const [last, setLast] = useState(null);
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.focus(); }, []);

  const [cam, setCam] = useState(false);
  const cartRef = useRef(cart); cartRef.current = cart;
  const handle = (code) => {
    const m = s.menu.find((x) => norm(x.barcode) && norm(x.barcode) === norm(code));
    let r;
    if (!m) { r = { ok: false, text: `Código ${code} no está registrado` }; toast(`Código ${code} no registrado`); }
    else if (!m.active) { r = { ok: false, text: `${m.name}: no disponible` }; toast(`${m.name} no está disponible`); }
    else if (!canAdd("i:" + m.id, cartRef.current || {}, s)) { r = { ok: false, text: `${m.name}: sin stock` }; toast(`${m.name}: sin stock`); }
    else { onFound(m); r = { ok: true, text: `Agregado: ${m.name}` }; }
    setLast(r);
    return r;
  };
  const submit = () => { const code = v.trim(); setV(""); if (code) handle(code); };

  return (
    <div className={cx("rounded-2xl border-2 border-dashed border-stone-300 bg-white px-4 py-3", className)}>
      <label className="text-xs font-bold uppercase tracking-wide text-stone-500" htmlFor="scan-input">Código de barras</label>
      <input
        id="scan-input" ref={ref} value={v} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        inputMode="numeric" autoComplete="off" placeholder="Escanea el producto (o escribe el código y Enter)"
        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base font-mono focus:outline-none focus:ring-2 focus:ring-orange-400"
      />
      {cameraPossible() && <button type="button" onClick={() => setCam(true)} className="mt-2 w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 text-sm font-semibold">Escanear con la cámara</button>}
      {cam && <CameraScan onCode={handle} onClose={() => { setCam(false); if (ref.current) ref.current.focus(); }} />}
      {last && <p role="status" className={cx("mt-1.5 text-sm font-semibold", last.ok ? "text-emerald-700" : "text-red-600")}>{last.text}</p>}
    </div>
  );
}
