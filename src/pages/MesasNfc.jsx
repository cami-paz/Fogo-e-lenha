import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useStore } from "../lib/store";
import { useToast } from "../ui/Toast";
import { Icon, Modal, Title, btn, btnG, btnP, card, inp, Confirm } from "../ui/kit";
import { cx, uid } from "../lib/format";
import { zoneOf } from "../lib/logic";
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
  const [newZone, setNewZone] = useState("");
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

      <div className={cx(card, "p-4 mb-4")}>
        <p className="text-sm font-semibold mb-1">Zonas y cocinas</p>
        <p className="text-xs text-stone-500 mb-3">Cada zona manda sus pedidos a una cocina. Ej.: Restaurante y Terraza → Cocina restaurante; Gelatería → Cocina gelatería.</p>
        <div className="flex flex-col gap-2 mb-3">
          {s.kitchens.map((k) => (
            <input key={k.id} className={inp} value={k.name} aria-label="Nombre de cocina" onChange={(e) => d({ type: "KITCHENS_SET", kitchens: s.kitchens.map((x) => (x.id === k.id ? { ...x, name: e.target.value } : x)) })} />
          ))}
          <button className={cx(btnG, "self-start")} onClick={() => d({ type: "KITCHENS_SET", kitchens: [...s.kitchens, { id: "k" + uid(), name: `Cocina ${s.kitchens.length + 1}` }] })}>+ Cocina</button>
        </div>
        <div className="flex flex-col gap-2">
          {s.zones.map((z) => (
            <div key={z.id} className="flex gap-2 items-center">
              <input className={inp} value={z.name} aria-label="Nombre de zona" onChange={(e) => d({ type: "ZONES_SET", zones: s.zones.map((x) => (x.id === z.id ? { ...x, name: e.target.value } : x)) })} />
              <select className={inp + " !w-auto"} value={z.kitchen} aria-label={`Cocina de ${z.name}`} onChange={(e) => d({ type: "ZONES_SET", zones: s.zones.map((x) => (x.id === z.id ? { ...x, kitchen: e.target.value } : x)) })}>
                {s.kitchens.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
              <button className={cx(btnG, "!px-3 text-red-600")} aria-label={`Eliminar zona ${z.name}`} onClick={() => (s.tables.some((n) => zoneOf(s, n).id === z.id) || s.zones.length < 2 ? toast("La zona tiene mesas: muévelas antes", "err") : d({ type: "ZONES_SET", zones: s.zones.filter((x) => x.id !== z.id) }))}>×</button>
            </div>
          ))}
          <div className="flex gap-2">
            <input className={inp} placeholder="Nueva zona (ej. Salón VIP)" value={newZone} onChange={(e) => setNewZone(e.target.value)} />
            <button className={btnG} onClick={() => { if (!newZone.trim()) return; d({ type: "ZONES_SET", zones: [...s.zones, { id: "z" + uid(), name: newZone.trim(), kitchen: s.kitchens[0].id }] }); setNewZone(""); }}>+ Zona</button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold">{s.tables.length} mesas</p>
        <button className={btnG} onClick={() => d({ type: "TABLE_ADD", zone: s.zones[0].id })}>+ Agregar mesa</button>
      </div>
      {s.zones.map((z) => {
        const zt = s.tables.filter((n) => zoneOf(s, n).id === z.id);
        if (!zt.length) return null;
        const kn = (s.kitchens.find((k) => k.id === z.kitchen) || {}).name;
        return (
          <section key={z.id} className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-stone-500 mb-2">{z.name} <span className="font-medium normal-case tracking-normal text-stone-400">→ {kn}</span></h2>
            <div className="flex flex-col gap-2">
              {zt.map((n) => (
                <div key={n} className={cx(card, "p-3 flex items-center gap-3 flex-wrap")}>
                  <span className="h-11 w-11 rounded-xl bg-stone-900 text-white grid place-items-center font-display text-lg font-semibold shrink-0">{n}</span>
                  <div className="flex-1 min-w-[10rem]">
                    <p className="text-xs text-stone-500 break-all select-all">{url(n)}</p>
                    <select className="mt-1 text-xs rounded-lg border border-stone-200 bg-white px-2 py-1" value={z.id} aria-label={`Zona de la mesa ${n}`} onChange={(e) => d({ type: "TABLE_ZONE", n, zone: e.target.value })}>
                      {s.zones.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </div>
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
          </section>
        );
      })}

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
