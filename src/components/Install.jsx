import { useEffect, useState } from "react";
import { Icon, Modal } from "../ui/kit";
import { cx } from "../lib/format";

let deferred = null; // el navegador entrega este evento una sola vez
const subs = new Set();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { deferred = null; subs.forEach((f) => f()); });
}
const standalone = () => typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);
const isIOS = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

// Botón "Instalar app": Android/Chrome/Edge (instalación directa) · iPhone (instrucciones) · otros (instrucciones)
export function InstallButton({ className, label = "Instalar app" }) {
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => { const f = () => force((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []);
  if (standalone()) return null;
  const click = async () => {
    if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) { /* ok */ } deferred = null; force((x) => x + 1); }
    else setHelp(true);
  };
  return (
    <>
      <button onClick={click} className={cx("flex items-center gap-2", className)}><Icon n="download" className="w-[18px] h-[18px]" />{label}</button>
      {help && (
        <Modal title="Instalar Fogo e Leña" onClose={() => setHelp(false)}>
          {isIOS() ? (
            <ol className="list-decimal pl-5 text-sm text-stone-700 flex flex-col gap-2">
              <li>Abre esta página en <b>Safari</b>.</li>
              <li>Toca el botón <b>Compartir</b> (cuadrado con flecha hacia arriba).</li>
              <li>Elige <b>Añadir a pantalla de inicio</b>.</li>
            </ol>
          ) : (
            <ol className="list-decimal pl-5 text-sm text-stone-700 flex flex-col gap-2">
              <li><b>Android (Chrome):</b> menú ⋮ → <b>Instalar app</b> o <b>Añadir a pantalla principal</b>.</li>
              <li><b>Computador (Chrome/Edge):</b> ícono de instalar ⊕ en la barra de direcciones.</li>
              <li>La instalación solo está disponible cuando la app se abre desde su dirección publicada (https).</li>
            </ol>
          )}
          <p className="text-xs text-stone-500 mt-4">Una vez instalada se abre como una app, a pantalla completa y también sin internet.</p>
        </Modal>
      )}
    </>
  );
}
