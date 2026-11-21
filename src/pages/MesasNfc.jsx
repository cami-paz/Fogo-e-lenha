import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useStore } from "../lib/store";
import { useToast } from "../ui/Toast";
import { Icon, Modal, Title, btn, btnG, btnP, card, inp, Confirm } from "../ui/kit";
import { cx } from "../lib/format";
import { defaultBase, isLocalBase, nfcSupported, normalizeBase, tableUrl, writeTag } from "../lib/nfc";

function QrModal({ n, url, onClose }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(url, { margin: 2, width: 480 }).then(setSrc).catch(() => setSrc("")); }, [url]);
  return (
    <Modal title={`QR · Mesa ${n}`} onClose={onClose}>
      <div className="text-center">
        {src ? <img src={src} alt={`QR de la mesa ${n}`} className="mx-auto w-64 h-64" /> : <p className="py-16 text-sm text-stone-400">Generando…</p>}
        <p className="text-xs text-stone-500 break-all mt-2">{url}</p>
        <a href={src} download={`mesa-${n}.png`} className={cx(btnP, "inline-block mt-4")}>Descargar PNG</a>
      </div>
    </Modal>
  );
}

export default function MesasNfc() {
  const { s, d } = useStore();
  const toast = useToast();
  const base = s.settings.baseUrl || defaultBase();
  const [draft, setDraft] = useState(base);
  const [qr, setQr] = useState(null);
  const [del, setDel] = useState(null);
  const [writing, setWriting] = useState(null);
  const url = (n) => tableUrl(base, n);
  const local = isLocalBase(base);
  const hasOpen = (n) => s.orders.some((o) => o.source === "mesa" && o.table === n && o.status === "open");

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast("Link copiado"); } catch (e) { toast("No se pudo copiar: selecciónalo a mano", "err"); }
  };
  const write = async (n) => {
    setWriting(n);
    try { await writeTag(url(n)); toast(`Etiqueta de Mesa ${n} grabada`); }
    catch (e) { toast(e && e.name === "AbortError" ? "Cancelado" : "No se pudo grabar. Acerca la etiqueta e intenta de nuevo", "err"); }
    setWriting(null);
  };

  return (
    <div className="max-w-3xl">
      <Title sub="Cada mesa tiene su propio link. Grábalo en una etiqueta NFC y el garzón abre directo el pedido de esa mesa.">Mesas y NFC</Title>

      <div className={cx(card, "p-4 mb-4")}>
        <p className="text-sm font-semibold mb-1">Dirección base de la app</p>
        <p className="text-xs text-stone-500 mb-2">Es la dirección pública donde publicas la app (ej. tu link de GitHub Pages). Los links de las mesas se arman a partir de ella.</p>
        <div className="flex gap-2">
          <input className={inp} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://tuusuario.github.io/fogo-e-lena/" />
          <button className={btnP} onClick={() => { d({ type: "SETTINGS", patch: { baseUrl: normalizeBase(draft) } }); toast("Dirección guardada"); }}>Guardar</button>
        </div>
        {local && (
          <p className="mt-3 text-xs rounded-lg bg-amber-50 text-amber-800 px-3 py-2 flex gap-2"><Icon n="alert" className="w-4 h-4 shrink-0" />Esta dirección es local o de prueba. Si grabas una etiqueta con ella, solo funcionará en este equipo. Usa la dirección final publicada antes de grabar etiquetas.</p>
        )}
      </div>

      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold">{s.tables.length} mesas</p>
        <button className={btnG} onClick={() => d({ type: "TABLE_ADD" })}>+ Agregar mesa</button>
      </div>
      <div className="flex flex-col gap-2">
        {s.tables.map((n) => (
          <div key={n} className={cx(card, "p-3 flex items-center gap-3 flex-wrap")}>
            <span className="h-11 w-11 rounded-xl bg-stone-900 text-white grid place-items-center font-display text-lg font-semibold shrink-0">{n}</span>
            <p className="flex-1 min-w-[10rem] text-xs text-stone-500 break-all select-all">{url(n)}</p>
            <div className="flex gap-1.5 flex-wrap">
              <button className={cx(btnG, "!px-3")} onClick={() => copy(url(n))}>Copiar</button>
              <button className={cx(btnG, "!px-3")} onClick={() => setQr(n)}>QR</button>
              <a className={cx(btnG, "!px-3")} href={url(n)} target="_blank" rel="noreferrer">Probar</a>
              {nfcSupported() && <button className={cx(btn, "!px-3 bg-stone-900 text-white")} disabled={writing === n} onClick={() => write(n)}>{writing === n ? "Acerca la etiqueta…" : "Grabar NFC"}</button>}
              <button className={cx(btnG, "!px-3 text-red-600")} onClick={() => (hasOpen(n) ? toast(`Mesa ${n} tiene un pedido abierto`, "err") : setDel(n))} aria-label={`Eliminar mesa ${n}`}>×</button>
            </div>
          </div>
        ))}
      </div>

      <div className={cx(card, "p-4 mt-5")}>
        <p className="font-display text-lg font-semibold mb-2">Cómo grabar las etiquetas</p>
        {!nfcSupported() && <p className="text-xs rounded-lg bg-stone-100 px-3 py-2 mb-3 text-stone-600">Este navegador no puede grabar NFC directamente (solo Chrome en Android). Usa la app gratuita <b>NFC Tools</b>.</p>}
        <ol className="list-decimal pl-5 text-sm text-stone-700 flex flex-col gap-1.5">
          <li>Publica la app y guarda arriba su dirección final.</li>
          <li>Compra etiquetas NFC <b>NTAG213 o NTAG215</b> (una por mesa).</li>
          <li>En Android: abre esta pantalla en Chrome y toca “Grabar NFC”, o usa NFC Tools → Escribir → URL/URI y pega el link de la mesa.</li>
          <li>Acerca el celular a la etiqueta para probar: debe abrir la mesa correcta.</li>
          <li>Recién entonces bloquea la etiqueta (opcional).</li>
        </ol>
        <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mt-3">No cambies la dirección base después de grabar: tendrías que regrabar todas las etiquetas. Si dudas, imprime también el QR como respaldo.</p>
      </div>

      {qr && <QrModal n={qr} url={url(qr)} onClose={() => setQr(null)} />}
      {del && <Confirm title={`Eliminar Mesa ${del}`} text="La mesa dejará de aparecer. Su etiqueta NFC dejará de funcionar." yes="Eliminar" onYes={() => { d({ type: "TABLE_DEL", n: del }); setDel(null); }} onClose={() => setDel(null)} />}
    </div>
  );
}
