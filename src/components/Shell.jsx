import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, Navigate } from "react-router-dom";
import { useStore } from "../lib/store";
import { VIEWS, homeOf } from "../lib/constants";
import { cx } from "../lib/format";
import { Icon } from "../ui/kit";
import { InstallButton } from "./Install";

export const Brand = ({ light }) => (
  <span className="flex items-center gap-2">
    <span className="h-8 w-8 rounded-xl bg-orange-500 grid place-items-center"><Icon n="flame" className="w-[18px] h-[18px] text-white" /></span>
    <span className={cx("font-display font-semibold text-lg leading-none", light ? "text-white" : "text-stone-900")}>Fogo e Leña</span>
  </span>
);

const isActive = (v, p) => (v === "garzon" ? /^\/(mesas|mesa|listos)(\/|$)/.test(p) : p === VIEWS[v].path || p.startsWith(VIEWS[v].path + "/"));

export function RequireAuth({ children }) {
  const { user, views } = useStore();
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (views.length === 0) return <NoViews />;
  return children;
}

function NoViews() {
  const { logout } = useStore();
  return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 max-w-sm text-center">
        <p className="font-display text-xl font-semibold mb-2">Sin vistas asignadas</p>
        <p className="text-sm text-stone-500 mb-4">Pídele al administrador que te asigne al menos una vista.</p>
        <button className="rounded-xl px-4 py-2.5 text-sm font-semibold bg-orange-500 text-white" onClick={logout}>Salir</button>
      </div>
    </div>
  );
}

export function Guard({ view, children }) {
  const { s, views } = useStore();
  if (views.includes(view)) return children;
  const off = s.settings.modules && s.settings.modules[view] === false;
  return (
    <div className="max-w-sm mx-auto text-center py-16 px-4">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-stone-200 grid place-items-center mb-4"><Icon n="key" className="w-6 h-6 text-stone-500" /></div>
      <p className="font-display text-xl font-semibold">No tienes acceso a esta vista</p>
      <p className="text-sm text-stone-500 mt-1 mb-5">{off ? "Este módulo está desactivado para tu negocio." : "Pídele al administrador que te la asigne."}</p>
      <Link to="/" className="inline-block rounded-xl px-4 py-2.5 text-sm font-semibold bg-stone-900 text-white">Ir a mi inicio</Link>
    </div>
  );
}

export function Home() {
  const { views } = useStore();
  return <Navigate to={VIEWS[homeOf(views)].path} replace />;
}

export function NotFound() {
  return (
    <div className="max-w-sm mx-auto text-center py-16 px-4">
      <p className="font-display text-xl font-semibold">Página no encontrada</p>
      <Link to="/" className="inline-block mt-4 rounded-xl px-4 py-2.5 text-sm font-semibold bg-stone-900 text-white">Ir al inicio</Link>
    </div>
  );
}

function CloudPill({ cloud }) {
  if (!cloud || cloud.status === "off") return null;
  const m = { ok: ["bg-emerald-400", "En línea"], syncing: ["bg-amber-400", "Conectando…"], offline: ["bg-stone-400", "Sin internet"], error: ["bg-red-500", "Sin nube"] }[cloud.status] || ["bg-stone-400", ""];
  return <span title={cloud.err || "Sincronizado con la nube"} className="inline-flex items-center gap-1.5 text-[11px] text-stone-300"><span className={"h-2 w-2 rounded-full " + m[0]} />{m[1]}</span>;
}

export default function Shell() {
  const { user, role, views, logout, cloud } = useStore();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [loc.pathname]);
  const dark = /^\/(cocina|bar)(\/|$)/.test(loc.pathname);
  const single = views.length === 1;                          // una sola vista: sin menú lateral
  const phone = single && views[0] === "garzon";            // garzón: columna tipo celular
  const groups = ["Operación", "Gestión"].map((g) => ({ g, items: views.filter((v) => VIEWS[v].group === g) })).filter((x) => x.items.length);

  const nav = (
    <>
      {groups.map(({ g, items }) => (
        <div key={g} className="mb-5">
          <p className="text-[11px] uppercase tracking-widest text-stone-500 mb-2 px-3">{g}</p>
          {items.map((v) => (
            <Link key={v} to={VIEWS[v].path} className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium mb-0.5 transition", isActive(v, loc.pathname) ? "bg-orange-500 text-white" : "text-stone-300 hover:bg-stone-800")}>
              <Icon n={VIEWS[v].icon} className="w-[18px] h-[18px]" />{VIEWS[v].label}
            </Link>
          ))}
        </div>
      ))}
    </>
  );
  const userCard = (
    <div className="mt-auto pt-4 border-t border-stone-800">
      <div className="px-3 mb-2"><CloudPill cloud={cloud} /></div>
      <div className="flex items-center gap-3 px-3 mb-2">
        <span className="h-9 w-9 rounded-full bg-stone-700 grid place-items-center text-sm font-bold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0"><p className="text-sm font-semibold text-white truncate">{user.name}</p><p className="text-xs text-stone-500 truncate">{role.label}</p></div>
      </div>
      <InstallButton className="w-full rounded-xl px-3 py-2.5 text-sm text-stone-300 hover:bg-stone-800 gap-3" />
      <button onClick={logout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-300 hover:bg-stone-800"><Icon n="out" className="w-[18px] h-[18px]" />Cerrar sesión</button>
    </div>
  );

  return (
    <div className={cx("min-h-screen", !single && "md:flex", dark ? "bg-stone-950" : "bg-stone-100")}>
      {!single && (
        <aside className="hidden md:flex flex-col w-64 shrink-0 bg-stone-900 p-4 sticky top-0 h-screen overflow-y-auto">
          <div className="mb-7 px-1"><Brand light /></div>
          {nav}{userCard}
        </aside>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className={cx("no-print sticky top-0 z-40 bg-stone-900 text-white px-4 h-14 flex items-center justify-between", !single && "md:hidden")}>
          <Brand light />
          {single ? (
            <div className="flex items-center gap-3 text-xs text-stone-300"><CloudPill cloud={cloud} /><InstallButton label="Instalar" className="text-orange-400 font-semibold" /><span>{user.name}</span><button onClick={logout} className="underline">Salir</button></div>
          ) : (
            <div className="flex items-center gap-3"><CloudPill cloud={cloud} /><button onClick={() => setOpen(true)} aria-label="Menú" className="h-10 w-10 -mr-2 grid place-items-center"><Icon n="menu" /></button></div>
          )}
        </header>
        {open && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <div className="w-72 max-w-[85%] bg-stone-900 p-4 flex flex-col overflow-y-auto animate-pop">
              <div className="mb-6 px-1"><Brand light /></div>{nav}{userCard}
            </div>
            <div className="flex-1 bg-stone-950/60" onClick={() => setOpen(false)} />
          </div>
        )}
        <main className={cx("flex-1 min-w-0", phone ? "w-full max-w-md mx-auto" : "p-4 md:p-8")}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
