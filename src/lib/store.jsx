import { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { reducer } from "./reducer";
import { seedState } from "./seed";
import { SEED_ROLES, SEED_USERS, DEFAULT_TABLES, DEFAULT_ZONES, DEFAULT_KITCHENS, DEFAULT_TABLE_ZONES, DEFAULT_BUFFET, userViews } from "./constants";

const KEY = "comandaflow-v2";
// migra datos guardados por versiones anteriores
const normalize = (p) => {
  const roles = { ...(p.roles || SEED_ROLES) };
  if (!roles.owner) roles.owner = SEED_ROLES.owner;
  if (roles.superadmin && roles.superadmin.label === "Super administrador") roles.superadmin = { ...roles.superadmin, label: SEED_ROLES.superadmin.label, desc: SEED_ROLES.superadmin.desc };
  let users = p.users || SEED_USERS;
  if (!users.some((u) => u.roleId === "owner")) users = [...users, SEED_USERS.find((u) => u.roleId === "owner")];
  const tables = p.tables || DEFAULT_TABLES;
  const settings = { buffet: DEFAULT_BUFFET, ...(p.settings || {}) };
  return { ...p, roles, users, tables, notes: p.notes || {}, settings, joins: p.joins || {}, zones: p.zones || DEFAULT_ZONES, kitchens: p.kitchens || DEFAULT_KITCHENS, tableZones: p.tableZones || DEFAULT_TABLE_ZONES };
};
const loadState = () => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { /* usa semilla */ }
  return seedState();
};
const get = (st, k) => { try { return window[st].getItem(k); } catch (e) { return null; } };
const set = (st, k, v) => { try { window[st].setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
const del = (st, k) => { try { window[st].removeItem(k); } catch (e) { /* sin almacenamiento */ } };

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [s, d] = useReducer(reducer, null, loadState);
  // sesión: por pestaña (sessionStorage) + opcional "mantener en este dispositivo" (localStorage)
  const [userId, setUserId] = useState(() => get("sessionStorage", "cf-user") || get("localStorage", "cf-device-user"));
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 30000);
    const onStorage = (e) => {
      if (e.key === KEY && e.newValue) { try { d({ type: "LOAD", state: normalize(JSON.parse(e.newValue)) }); } catch (err) { /* ignora */ } }
    };
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(id); window.removeEventListener("storage", onStorage); };
  }, []);
  useEffect(() => { set("localStorage", KEY, JSON.stringify(s)); }, [s]);

  const user = s.users.find((u) => u.id === userId && u.active) || null; // si lo desactivan, se cierra su sesión
  const role = user ? s.roles[user.roleId] || null : null;
  const views = useMemo(() => (user && role ? userViews(user, s.roles, s.settings.modules) : []), [user, role, s.roles, s.settings.modules]);

  const value = useMemo(() => ({
    s, d, user, role, views,
    session: user ? { name: user.name, id: user.id } : null,
    login: (u, remember) => {
      setUserId(u.id); set("sessionStorage", "cf-user", u.id);
      if (remember) set("localStorage", "cf-device-user", u.id); else del("localStorage", "cf-device-user");
      d({ type: "USER_LOGIN", id: u.id });
    },
    logout: () => { setUserId(null); del("sessionStorage", "cf-user"); del("localStorage", "cf-device-user"); },
  }), [s, user, role, views]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
