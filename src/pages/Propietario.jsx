import { MODULES, moduleOn } from "../lib/constants";
import { Switch, Title, card, inp, Field } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { cx } from "../lib/format";

// Panel de la propietaria: decide qué módulos existen para este negocio (y para el administrador)
export function Propietario({ s, d }) {
  const toast = useToast();
  const mods = s.settings.modules || {};
  const set = (key, on) => { d({ type: "SETTINGS", patch: { modules: { ...mods, [key]: on } } }); toast(`${MODULES.find((m) => m.key === key).label}: ${on ? "activado" : "desactivado"}`); };
  const off = MODULES.filter((m) => !moduleOn(mods, m.key)).length;
  const admins = s.users.filter((u) => (s.roles[u.roleId] || {}).locked && !(s.roles[u.roleId] || {}).owner);
  return (
    <div className="max-w-2xl">
      <Title sub="Solo tú ves este panel. Lo que apagues aquí desaparece para el administrador y para todos los roles.">Panel de propietaria</Title>

      <div className={cx(card, "p-4 mb-4")}>
        <Field label="Nombre del negocio (sale en los comprobantes)">
          <input className={inp} value={s.settings.businessName ?? "Fogo e Leña"} onChange={(e) => d({ type: "SETTINGS", patch: { businessName: e.target.value } })} />
        </Field>
      </div>

      <div className={cx(card, "mb-4")}>
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <p className="font-display text-lg font-semibold">Módulos habilitados</p>
          <span className="text-xs text-stone-500">{MODULES.length - off} de {MODULES.length} activos</span>
        </div>
        <ul className="divide-y divide-stone-100">
          {MODULES.map((m) => {
            const on = moduleOn(mods, m.key);
            return (
              <li key={m.key} className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0"><p className={cx("font-semibold", !on && "text-stone-400")}>{m.label}</p><p className="text-xs text-stone-500">{m.desc}</p></div>
                <Switch on={on} label={m.label} onChange={() => set(m.key, !on)} />
              </li>
            );
          })}
        </ul>
      </div>

      <div className={cx(card, "p-4")}>
        <p className="font-display text-lg font-semibold mb-1">Administradores</p>
        <p className="text-xs text-stone-500 mb-3">Crean usuarios y roles, y ven solo los módulos que dejaste activos. Se gestionan en Usuarios.</p>
        {admins.length === 0 && <p className="text-sm text-stone-400">No hay administradores.</p>}
        {admins.map((u) => <p key={u.id} className="text-sm py-1">{u.name} <span className="text-stone-400">· {u.username}{u.active ? "" : " · desactivado"}</span></p>)}
        <p className="text-xs text-stone-400 mt-3">Cambia tu PIN de propietaria en Usuarios (usuario “cami”, PIN inicial 9999).</p>
      </div>
    </div>
  );
}
