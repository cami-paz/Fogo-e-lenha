import { useState } from "react";
import { uid, cx, fmtDate } from "../lib/format";
import { VIEWS, ASSIGNABLE, userViews, shortView } from "../lib/constants";
import { inp, btnP, btnG, card, Switch, Modal, Field, Title, Confirm, Kpi } from "../ui/kit";

export function ViewChecks({ value, onChange, disabled }) {
  return (
    <div className="grid sm:grid-cols-2 gap-x-6">
      {["Operación", "Gestión"].map((g) => (
        <div key={g}>
          <p className="text-[11px] font-bold uppercase tracking-wide text-stone-400 mt-2 mb-1">{g}</p>
          {ASSIGNABLE.filter((v) => VIEWS[v].group === g).map((v) => (
            <label key={v} className={cx("flex items-center gap-2.5 py-1.5 text-sm", disabled && "opacity-60")}>
              <input type="checkbox" className="h-4 w-4 accent-orange-500" disabled={disabled} checked={value.includes(v)}
                onChange={() => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])} />
              {VIEWS[v].label}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Usuarios({ s, d, me }) {
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [err, setErr] = useState("");
  const meOwner = !!(s.roles[me.roleId] || {}).owner;
  const roleEntries = Object.entries(s.roles).filter(([, r]) => meOwner || !r.owner); // el administrador no ve ni asigna el rol de propietaria
  const shownUsers = s.users.filter((u) => meOwner || !(s.roles[u.roleId] || {}).owner);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const openNew = () => {
    const first = roleEntries.find(([, r]) => !r.locked);
    setForm({ name: "", username: "", pin: "", roleId: first ? first[0] : "superadmin", custom: false, views: [], active: true });
    setErr("");
  };
  const openEdit = (u) => {
    setForm({ id: u.id, name: u.name, username: u.username, pin: "", roleId: u.roleId, custom: !!u.views, views: u.views ? [...u.views] : [], active: u.active });
    setErr("");
  };
  const changeRole = (rid) => set({ roleId: rid, custom: false, views: [] });
  const toggleCustom = () => set({ custom: !form.custom, views: !form.custom ? [...((s.roles[form.roleId] || {}).views || [])] : [] });
  const formRole = form ? s.roles[form.roleId] : null;
  const formSuper = !!(formRole && formRole.locked);
  const editingSelf = !!(form && form.id === me.id);
  const effective = form ? (form.custom ? form.views : (formRole ? formRole.views : [])) : [];

  const save = () => {
    const name = form.name.trim(), username = form.username.trim().toLowerCase();
    if (!name) return setErr("Escribe el nombre.");
    if (!/^[a-z0-9._-]{3,20}$/.test(username)) return setErr("El usuario debe tener entre 3 y 20 caracteres: minúsculas, números, punto, guion o guion bajo.");
    if (s.users.some((u) => u.username === username && u.id !== form.id)) return setErr("Ese nombre de usuario ya existe.");
    if ((!form.id || form.pin) && !/^\d{4,6}$/.test(form.pin)) return setErr("El PIN debe tener entre 4 y 6 números.");
    const views = formSuper || !form.custom ? null : form.views;
    if (views && views.length === 0) return setErr("Selecciona al menos una vista.");
    const base = { name, username, roleId: form.roleId, views, active: form.active };
    if (form.id) d({ type: "USER_UPDATE", id: form.id, patch: form.pin ? { ...base, pin: form.pin } : base });
    else d({ type: "USER_ADD", user: { id: "u_" + uid(), pin: form.pin, lastLogin: null, ...base } });
    setForm(null);
  };
  const remove = (u) => setDel(u);

  return (
    <div>
      <Title sub="Crea usuarios, asígnales un rol y decide qué vistas puede ver cada uno." right={<button className={btnP} onClick={openNew}>+ Nuevo usuario</button>}>Usuarios</Title>
      <div className="grid grid-cols-3 gap-3 mb-5 max-w-xl">
        <Kpi label="Usuarios" value={shownUsers.length} />
        <Kpi label="Activos" value={shownUsers.filter((u) => u.active).length} tone="text-emerald-600" />
        <Kpi label="Roles" value={roleEntries.length} />
      </div>
      <div className={cx(card, "overflow-hidden")}>
        {shownUsers.map((u, i) => {
          const r = s.roles[u.roleId], vs = userViews(u, s.roles, s.settings.modules);
          return (
            <div key={u.id} className={cx("flex items-center gap-3 px-4 py-3.5 flex-wrap", i > 0 && "border-t border-stone-100", !u.active && "opacity-60")}>
              <div className="h-10 w-10 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center shrink-0">{(u.name[0] || "?").toUpperCase()}</div>
              <div className="flex-1 min-w-[200px]">
                <p className="font-semibold">{u.name}{u.id === me.id && <span className="ml-2 text-[11px] bg-stone-900 text-white rounded-full px-2 py-0.5 align-middle">Tú</span>}{!u.active && <span className="ml-2 text-[11px] bg-stone-200 rounded-full px-2 py-0.5 align-middle">Desactivado</span>}</p>
                <p className="text-xs text-stone-500">@{u.username} · {r ? r.label : "Sin rol"} · último ingreso: {fmtDate(u.lastLogin)}</p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {vs.map((v) => <span key={v} className="text-[11px] bg-stone-100 rounded-full px-2 py-0.5">{shortView(v)}</span>)}
                  {u.views && <span className="text-[11px] bg-violet-100 text-violet-700 rounded-full px-2 py-0.5">vistas personalizadas</span>}
                </div>
              </div>
              {u.id !== me.id && <Switch on={u.active} onChange={() => d({ type: "USER_UPDATE", id: u.id, patch: { active: !u.active } })} />}
              <button className={btnG} onClick={() => openEdit(u)}>Editar</button>
              {u.id !== me.id && <button className="text-stone-400 hover:text-red-600 text-xl px-1" aria-label={`Eliminar ${u.name}`} onClick={() => remove(u)}>×</button>}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-stone-400 mt-3">Demo: los PIN se guardan en este navegador. En la versión real se validan en el servidor.</p>

      {del && <Confirm title="Eliminar usuario" text={`¿Eliminar a ${del.name}? No se puede deshacer.`} yes="Eliminar" onYes={() => d({ type: "USER_DEL", id: del.id })} onClose={() => setDel(null)} />}
      {form && (
        <Modal title={form.id ? "Editar usuario" : "Nuevo usuario"} wide onClose={() => setForm(null)}>
          <div className="flex flex-col gap-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nombre"><input className={inp} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ej: María Soto" /></Field>
              <Field label="Usuario (para ingresar)"><input className={inp} autoCapitalize="none" value={form.username} onChange={(e) => set({ username: e.target.value.toLowerCase().replace(/\s/g, "") })} placeholder="ej: maria" /></Field>
              <Field label={form.id ? "Nuevo PIN (vacío = no cambiar)" : "PIN (4 a 6 números)"}><input className={inp} inputMode="numeric" maxLength={6} value={form.pin} onChange={(e) => set({ pin: e.target.value.replace(/\D/g, "") })} placeholder="••••" /></Field>
              <Field label="Rol">
                <select className={inp} disabled={editingSelf} value={form.roleId} onChange={(e) => changeRole(e.target.value)}>
                  {roleEntries.map(([id, r]) => <option key={id} value={id}>{r.label} · {r.device}</option>)}
                </select>
              </Field>
            </div>
            {editingSelf && <p className="text-xs text-stone-500">No puedes cambiar tu propio rol ni desactivarte.</p>}
            {formSuper ? (
              <div className="rounded-xl bg-orange-50 border border-orange-200 p-3 text-sm text-orange-900">Este rol tiene acceso total: todas las vistas, incluida la gestión de usuarios y roles.</div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">Vistas que puede ver</p>
                    <p className="text-xs text-stone-500">{form.custom ? "Personalizadas para este usuario" : `Las del rol ${formRole ? formRole.label : ""}`}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm"><Switch on={form.custom} onChange={toggleCustom} /><span>Personalizar</span></div>
                </div>
                <ViewChecks value={effective} onChange={(v) => set({ views: v })} disabled={!form.custom} />
              </div>
            )}
            {!editingSelf && <div className="flex items-center gap-3 text-sm"><Switch on={form.active} onChange={() => set({ active: !form.active })} /><span>Usuario activo</span></div>}
            {err && <p role="alert" className="text-sm text-red-600 font-medium">{err}</p>}
            <button className={btnP} onClick={save}>{form.id ? "Guardar cambios" : "Crear usuario"}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
