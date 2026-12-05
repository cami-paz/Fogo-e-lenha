import { useEffect, useRef, useState } from "react";
import { Modal } from "../ui/kit";
import { cx } from "../lib/format";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];
export const cameraPossible = () => typeof navigator !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

// Lee códigos con la cámara: usa BarcodeDetector del navegador (Chrome/Android) y, si no existe, la librería ZXing.
// onCode(texto) devuelve { ok, text } para mostrar el resultado; la cámara sigue abierta para escanear varios.
export default function CameraScan({ onCode, onClose }) {
  const video = useRef(null);
  const cb = useRef(onCode); cb.current = onCode;
  const [msg, setMsg] = useState({ ok: true, text: "Apunta al código de barras" });
  const [err, setErr] = useState("");

  useEffect(() => {
    let stopped = false, stream = null, timer = null, controls = null;
    const last = { code: "", at: 0 };
    const found = (raw) => {
      const code = String(raw || "").trim(); const now = Date.now();
      if (!code || (code === last.code && now - last.at < 2500)) return;
      last.code = code; last.at = now;
      try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* sin vibración */ }
      const r = cb.current(code);
      if (r) setMsg(r);
    };
    (async () => {
      try {
        if (!window.isSecureContext) throw Object.assign(new Error("insecure"), { name: "InsecureContext" });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
        if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = video.current; v.srcObject = stream; v.setAttribute("playsinline", "true"); await v.play();
        if ("BarcodeDetector" in window) {
          const det = new window.BarcodeDetector({ formats: FORMATS });
          timer = setInterval(async () => { try { const r = await det.detect(v); if (r && r[0]) found(r[0].rawValue); } catch (e) { /* frame no listo */ } }, 220);
        } else {
          const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
          const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF, BarcodeFormat.QR_CODE]], [DecodeHintType.TRY_HARDER, true]]);
          const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
          controls = await reader.decodeFromStream(stream, v, (res) => { if (res) found(res.getText()); });
        }
      } catch (e) {
        if (stopped) return;
        setErr(e && e.name === "NotAllowedError" ? "No hay permiso para usar la cámara. Permítela en el candado del navegador y vuelve a abrir."
          : e && e.name === "InsecureContext" ? "La cámara solo funciona con la página en https."
          : e && e.name === "NotFoundError" ? "Este equipo no tiene cámara."
          : "No se pudo abrir la cámara.");
      }
    })();
    return () => {
      stopped = true; if (timer) clearInterval(timer);
      try { if (controls) controls.stop(); } catch (e) { /* ya parado */ }
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <Modal title="Escanear con la cámara" onClose={onClose}>
      {err ? <p className="text-sm text-red-600 py-6 text-center">{err}</p> : (
        <>
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3]">
            <video ref={video} muted playsInline className="w-full h-full object-cover" data-testid="cam-video" />
            <div className="absolute inset-x-6 top-1/2 h-0.5 bg-red-500/80 pointer-events-none" />
          </div>
          <p role="status" className={cx("mt-3 text-sm font-semibold text-center", msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p>
          <p className="text-xs text-stone-500 text-center mt-1">Puedes escanear varios productos seguidos.</p>
        </>
      )}
      <button onClick={onClose} className="mt-4 w-full rounded-xl bg-stone-900 text-white py-3 font-bold">Listo</button>
    </Modal>
  );
}
