import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { DEMO_LOGINS, VIEWS, homeOf, userViews } from "../lib/constants";
import { safeNext } from "../lib/nfc";
import { Brand } from "../components/Shell";
import { InstallButton } from "../components/Install";
import { Icon } from "../ui/kit";

export default function Login() {
  const { s, user, views, login } = useStore();
  const [q] = useSearchParams();
  const nav = useNavigate();
  const next = safeNext(q.get("next"));
  const mesaN = next && (next.match(/^\/mesa\/(\d+)/) || [])[1];
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);

  if (user && views.length) return <Navigate to={next || VIEWS[homeOf(views)].path} replace />;

  const submit = () => {
    const u = s.users.find((x) => x.username === username.trim().toLowerCase());
    if (!u || u.pin !== pin.trim()) return setErr("Usuario o PIN incorrecto.");
    if (!u.active) return setErr("Tu usuario está desactivado. Habla con el administrador.");
    const v = userViews(u, s.roles, s.settings.modules);
    if (v.length === 0) return setErr("Tu usuario no tiene vistas asignadas. Habla con el administrador.");
    login(u, remember);
    nav(next || VIEWS[homeOf(v)].path, { replace: true });
  };
  const fld = "w-full rounded-xl bg-stone-950 border border-stone-700 px-4 py-3.5 text-base text-white placeholder-stone-600 focus:outline-none focus:ring-2 focus:ring-orange-500";

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 lg:grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-orange-600 via-orange-700 to-stone-900">
        <Brand light />
        <div>
          <h1 className="font-display text-5xl font-semibold leading-[1.05]">Toca la mesa.<br />Toma el pedido.</h1>
          <p className="mt-4 text-orange-100/80 max-w-sm">Piso, cocina, bar, caja e inventario en un solo flujo. Cada etiqueta NFC abre directo la mesa correcta.</p>
        </div>
        <p className="text-xs text-orange-100/60">Fogo e Leña · Operación de restaurante</p>
      </div>
      <div className="flex flex-col justify-center px-5 py-10 max-w-md w-full mx-auto">
        <div className="lg:hidden mb-8"><Brand light /></div>
        {mesaN && (
          <div className="mb-5 rounded-2xl bg-orange-500/15 border border-orange-500/40 px-4 py-3 flex items-center gap-3">
            <span className="h-9 w-9 rounded-full bg-orange-500 grid place-items-center shrink-0"><Icon n="nfc" className="w-5 h-5 text-white" /></span>
            <p className="text-sm font-medium">Inicia sesión para abrir la <b>Mesa {mesaN}</b></p>
          </div>
        )}
        <h2 className="font-display text-3xl font-semibold mb-1">Ingresar</h2>
        <p className="text-stone-400 text-sm mb-6">Usa tu usuario y PIN. Verás solo las vistas que te asignaron.</p>
        <div onKeyDown={(e) => e.key === "Enter" && submit()} className="flex flex-col gap-4">
          <label className="block"><span className="text-xs font-semibold text-stone-400">Usuario</span>
            <input className={fld + " mt-1"} autoCapitalize="none" autoCorrect="off" autoComplete="username" placeholder="ej. ana" value={username} onChange={(e) => { setUsername(e.target.value); setErr(""); }} />
          </label>
          <label className="block"><span className="text-xs font-semibold text-stone-400">PIN</span>
            <input className={fld + " mt-1"} type="password" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="••••" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setErr(""); }} />
          </label>
          <label className="flex items-center gap-2.5 text-sm text-stone-300 cursor-pointer select-none">
            <input type="checkbox" className="h-4 w-4 accent-orange-500" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Mantener sesión en este dispositivo
          </label>
          {err && <p role="alert" className="text-sm text-red-400 font-medium">{err}</p>}
          <button type="button" onClick={submit} className="rounded-xl bg-orange-500 hover:bg-orange-600 active:scale-[.98] transition text-white font-semibold py-3.5">Entrar</button>
        </div>
        <InstallButton className="mt-6 w-full justify-center rounded-xl border border-stone-700 py-3 text-sm font-semibold text-stone-200 hover:bg-stone-900" />
        <button onClick={() => setDemo(!demo)} className="mt-5 text-sm text-stone-400 underline text-left">{demo ? "Ocultar" : "Ver"} cuentas de demostración</button>
        {demo && (
          <div className="mt-3 rounded-2xl bg-stone-900 border border-stone-800 divide-y divide-stone-800">
            {DEMO_LOGINS.map((x) => (
              <div key={x.username} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div><p className="font-semibold">{(s.roles[x.roleId] || {}).label || x.roleId}</p><p className="text-xs text-stone-500">usuario: {x.username} · PIN: {x.pin}</p></div>
                <button type="button" onClick={() => { setUsername(x.username); setPin(x.pin); setErr(""); }} className="text-xs font-semibold rounded-full bg-stone-800 hover:bg-stone-700 px-3 py-1.5">Usar</button>
              </div>
            ))}
            <p className="px-4 py-2 text-[11px] text-stone-500">Si cambias un PIN, usa el nuevo.</p>
          </div>
        )}
      </div>
    </div>
  );
}
