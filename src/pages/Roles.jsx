import { useState } from "react";
import { uid, cx } from "../lib/format";
import { ASSIGNABLE, DEVICES, shortView } from "../lib/constants";
import { inp, btn, btnP, btnG, card, Modal, Field, Title, Confirm } from "../ui/kit";

export function Permisos({ s, d, me }) {
  const [m, setM] = useState(null);
  const [reset, setReset] = useState(false);
  const meOwner = !!(me && (s.roles[me.roleId] || {}).owner);
  const roles = Object.entries(s.roles).filter(([, r]) => meOwner || !r.owner);
  const nUsers = (rid) => s.users.filter((u) => u.roleId === rid).length;
  const toggle = (rid, v) => {
    const r = s.roles[rid];
    d({ type: "ROLE_UPDATE", id: rid, patch: { views: r.views.includes(v) ? r.views.filter((x) => x !== v) : [...r.views, v] } });
  };
  const saveRole = () => {
    const label = m.label.trim();
    if (!label) return;
    if (m.id) d({ type: "ROLE_UPDATE", id: m.id, patch: { label, device: m.device, desc: m.desc.trim() } });
    else d({ type: "ROLE_ADD", id: "r_" + uid(), role: { label, device: m.device, desc: m.desc.trim(), views: [] } });
    setM(null);
  };
  return (
    <div>
      <Title sub="Cada rol define qué vistas ve por defecto. Los cambios se aplican a todos sus usuarios (salvo los que tengan vistas personalizadas)." right={<button className={btnP} onClick={() => setM({ label: "", device: "Web", desc: "" })}>+ Nuevo rol</button>}>Roles y permisos</Title>
      <div className={cx(card, "overflow-x-auto")}>
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-left text-xs text-stone-500 border-b">
              <th className="p-3 font-semibold">Rol</th>
              <th className="p-3 font-semibold">Usuarios</th>
              {ASSIGNABLE.map((v) => <th key={v} className="p-3 text-center font-semibold">{shortView(v)}</th>)}
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {roles.map(([rid, r]) => (
              <tr key={rid} className="border-b border-stone-100 last:border-0">
                <td className="p-3 min-w-[200px]"><p className="font-semibold">{r.label} <span className="text-[11px] bg-stone-100 rounded-full px-2 py-0.5 font-normal">{r.device}</span></p><p className="text-xs text-stone-500 max-w-[260px]">{r.desc}</p></td>
                <td className="p-3">{nUsers(rid)}</td>
                {ASSIGNABLE.map((v) => (
                  <td key={v} className="p-3 text-center">
                    {r.locked ? <span className="text-emerald-600 font-bold">✓</span>
                      : <input type="checkbox" className="h-4 w-4 accent-orange-500" aria-label={`${r.label}: ${shortView(v)}`} checked={r.views.includes(v)} onChange={() => toggle(rid, v)} />}
                  </td>
                ))}
                <td className="p-3 text-right">{r.locked ? <span className="text-xs text-stone-400">Bloqueado</span> : <button className={btnG + " !py-1.5"} onClick={() => setM({ id: rid, label: r.label, device: r.device, desc: r.desc })}>Editar</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-stone-500 mt-3">“Usuarios” y “Roles y permisos” son exclusivas del administrador y la propietaria. Los módulos apagados en el Panel de propietaria no se pueden activar desde aquí.</p>

      {m && (
        <Modal title={m.id ? "Editar rol" : "Nuevo rol"} onClose={() => setM(null)}>
          <div className="flex flex-col gap-3">
            <Field label="Nombre del rol"><input className={inp} value={m.label} onChange={(e) => setM({ ...m, label: e.target.value })} placeholder="Ej: Jefe de turno" /></Field>
            <Field label="Dispositivo"><select className={inp} value={m.device} onChange={(e) => setM({ ...m, device: e.target.value })}>{DEVICES.map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Descripción"><input className={inp} value={m.desc} onChange={(e) => setM({ ...m, desc: e.target.value })} /></Field>
            <button disabled={!m.label.trim()} className={btnP} onClick={saveRole}>{m.id ? "Guardar rol" : "Crear rol"}</button>
            {m.id && (nUsers(m.id) > 0
              ? <p className="text-xs text-stone-500">No se puede eliminar: tiene {nUsers(m.id)} usuario(s) asignado(s).</p>
              : <button className="text-sm text-red-600 underline text-left" onClick={() => { d({ type: "ROLE_DEL", id: m.id }); setM(null); }}>Eliminar rol</button>)}
          </div>
        </Modal>
      )}

      <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-red-800">Restablece los datos de ejemplo (pedidos, gastos, stock, menú). No borra usuarios ni roles.</p>
        <button className={btn + " bg-red-600 text-white"} onClick={() => setReset(true)}>Restablecer demo</button>
      </div>
      {reset && <Confirm title="Restablecer demo" text="Se borran pedidos, gastos y cambios de stock y menú, y vuelven los datos de ejemplo. Los usuarios y roles se conservan." yes="Restablecer" onYes={() => d({ type: "RESET" })} onClose={() => setReset(false)} />}
    </div>
  );
}
