import { createContext, useCallback, useContext, useRef, useState } from "react";
import { cx, uid } from "../lib/format";
import { Icon } from "./kit";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const timers = useRef({});
  const push = useCallback((text, tone = "ok") => {
    const id = uid();
    setItems((x) => [...x.slice(-2), { id, text, tone }]);
    timers.current[id] = setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed top-3 inset-x-0 z-[70] flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx("animate-pop pointer-events-auto flex items-center gap-2 rounded-full pl-3 pr-4 py-2 text-sm font-semibold shadow-lg", t.tone === "err" ? "bg-red-600 text-white" : "bg-stone-900 text-white")}>
            <Icon n={t.tone === "err" ? "alert" : "check"} className="w-4 h-4 text-emerald-400" />{t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
