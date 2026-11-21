import { useState, useEffect } from "react";
import { cx } from "../lib/format";
import { PAY } from "../lib/constants";

export const ICONS = {
  chart: "M3 3v18h18|M7 15l4-4 3 3 5-6",
  wallet: "M12 1v22|M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20|M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5z",
  box: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z|M3.27 6.96L12 12.01l8.73-5.05|M12 22.08V12",
  flame: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z",
  cup: "M8 22h8|M12 11v11|M20 3H4l8 8z",
  card: "M1 4h22v16H1z|M1 10h22",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M23 21v-2a4 4 0 0 0-3-3.87|M16 3.13a4 4 0 0 1 0 7.75",
  tag: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z|M7 7h.01",
  clip: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2|M9 3h6v4H9z",
  out: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4|M16 17l5-5-5-5|M21 12H9",
  nfc: "M6 8.32a7.43 7.43 0 0 1 0 7.36|M9.46 6.21a11.76 11.76 0 0 1 0 11.58|M12.91 4.1a16.1 16.1 0 0 1 .01 15.8|M16.37 2a20.16 20.16 0 0 1 0 20",
  chevL: "M15 18l-6-6 6-6",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.3-4.3",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18|M6 6l12 12",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9|M13.7 21a2 2 0 0 1-3.4 0",
  menu: "M3 6h18|M3 12h18|M3 18h18",
  copy: "M9 9h11v11H9z|M5 15V5a1 1 0 0 1 1-1h10",
  qr: "M3 3h7v7H3z|M14 3h7v7h-7z|M3 14h7v7H3z|M14 14h3v3h-3z|M20 14v3|M14 20h3|M20 20h1",
  grid: "M3 3h7v7H3z|M14 3h7v7h-7z|M3 14h7v7H3z|M14 14h7v7h-7z",
  home: "M3 11l9-8 9 8|M5 10v10h14V10",
  volume: "M11 5L6 9H2v6h4l5 4V5z|M15.5 8.5a5 5 0 0 1 0 7|M19 5a10 10 0 0 1 0 14",
  volumeOff: "M11 5L6 9H2v6h4l5 4V5z|M22 9l-6 6|M16 9l6 6",
  plus: "M12 5v14|M5 12h14",
  download: "M12 3v12|M7 10l5 5 5-5|M5 21h14",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z|M9 12l2 2 4-4",
  alert: "M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z|M12 9v4|M12 17h.01",
  key: "M21 2l-2 2|M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z|M15.5 7.5l3 3L22 7l-3-3",
};

export const Icon = ({ n, className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {(ICONS[n] || "").split("|").map((d, i) => <path key={i} d={d} />)}
  </svg>
);

export const inp = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400";

export const btn = "rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-95 disabled:opacity-40 disabled:active:scale-100";

export const btnP = btn + " bg-orange-500 hover:bg-orange-600 text-white";

export const btnG = btn + " bg-white border border-stone-300 hover:bg-stone-50 text-stone-800";

export const card = "bg-white rounded-2xl border border-stone-200 shadow-sm";

export const Switch = ({ on, onChange, label }) => (
  <button onClick={onChange} role="switch" aria-label={label} aria-checked={on} className={cx("relative h-7 w-12 rounded-full transition shrink-0", on ? "bg-emerald-500" : "bg-stone-300")}>
    <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white transition-all", on ? "left-6" : "left-1")} />
  </button>
);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className={cx("bg-white w-full rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5 pb-8 sm:pb-5", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-xl">{title}</h3>
          <button onClick={onClose} aria-label="Cerrar" className="h-9 w-9 -mr-2 grid place-items-center rounded-full text-stone-400 hover:bg-stone-100 text-2xl leading-none">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function NumInput({ value, onCommit, className = inp, step = "any" }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const commit = () => { const n = parseFloat(v); if (!isNaN(n) && n !== value) onCommit(n); else setV(String(value)); };
  return <input type="number" inputMode="decimal" step={step} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className={className} />;
}

export const Field = ({ label, children }) => (
  <label className="block"><span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">{label}</span><div className="mt-1">{children}</div></label>
);

export const Title = ({ children, sub, right }) => (
  <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
    <div><h1 className="font-display text-2xl md:text-3xl font-semibold text-stone-900">{children}</h1>{sub && <p className="text-sm text-stone-500 mt-1">{sub}</p>}</div>
    {right}
  </div>
);

export const Stepper = ({ qty, onDec, onInc, disInc, dark }) => (
  <div className={cx("flex items-center gap-1 rounded-full p-1", dark ? "bg-stone-700" : "bg-stone-900")}>
    <button onClick={onDec} className="h-9 w-9 rounded-full text-white text-xl active:scale-90">−</button>
    <span className="w-6 text-center text-white font-bold">{qty}</span>
    <button onClick={onInc} disabled={disInc} className="h-9 w-9 rounded-full text-white text-xl active:scale-90 disabled:opacity-30">+</button>
  </div>
);

export const PayButtons = ({ onPay, disabled }) => (
  <div className="grid grid-cols-3 gap-2">
    {PAY.map((m) => <button key={m} disabled={disabled} onClick={() => onPay(m)} className={btnP + " !px-2"}>{m}</button>)}
  </div>
);

export function Confirm({ title, text, yes, onYes, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-stone-600 mb-5">{text}</p>
      <div className="flex gap-2 justify-end">
        <button className={btnG} onClick={onClose}>Cancelar</button>
        <button className={btn + " bg-red-600 text-white"} onClick={() => { onYes(); onClose(); }}>{yes}</button>
      </div>
    </Modal>
  );
}

export const Kpi = ({ label, value, tone, sub, big }) => (
  <div className={cx("rounded-2xl p-4 border", big ? "bg-stone-900 text-white border-stone-900" : "bg-white border-stone-200")}>
    <p className={cx("text-xs", big ? "text-stone-400" : "text-stone-500")}>{label}</p>
    <p className={cx("font-display text-2xl md:text-3xl font-semibold mt-1", tone)}>{value}</p>
    {sub && <p className={cx("text-xs mt-1", big ? "text-stone-400" : "text-stone-400")}>{sub}</p>}
  </div>
);
