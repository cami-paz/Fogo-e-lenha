import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { reducer } from "./reducer";
import { seedState } from "./seed";
import { CLOUD } from "./config";
import { cloudOn, loadCloudConfig, fetchRows, pushRows, toRows, applyRows, hashValue } from "./sync";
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
  return { ...p, roles, users, tables, notes: p.notes || {}, settings, joins: p.joins || {}, spare: p.spare || [], zones: p.zones || DEFAULT_ZONES, kitchens: p.kitchens || DEFAULT_KITCHENS, tableZones: p.tableZones || DEFAULT_TABLE_ZONES };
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


// ---- nube: sube cambios locales y baja los de otros aparatos ----
const CK = "cf-cloud";
const TOMB = hashValue({ _del: true });
function useCloud(s, d) {
  const [cloud, setCloud] = useState({ status: "off", err: "", at: 0 });
  const [on, setOn] = useState(false);
  const sRef = useRef(s); sRef.current = s;
  const busy = useRef(false);
  const meta = useRef(null);
  if (!meta.current) { let m = {}; try { m = JSON.parse(window.localStorage.getItem(CK)) || {}; } catch (e) { /* nuevo */ } meta.current = { synced: {}, ...m }; }
  const save = () => set("localStorage", CK, JSON.stringify(meta.current));

  const pull = async () => {
    const m = meta.current; const first = !m.once;
    const since = !first && m.cursor ? new Date(new Date(m.cursor).getTime() - 5000).toISOString() : null;
    const rows = await fetchRows(since);
    if (first && rows.length === 0) { m.once = true; save(); return false; } // nube vacía: este aparato la inicia
    const fresh = rows.filter((r) => m.synced[r.key] !== hashValue(r.value));
    if (first) d({ type: "LOAD", state: applyRows({ ...sRef.current, orders: [] }, rows) });
    else if (fresh.length) d({ type: "REMOTE", rows: fresh });
    for (const r of fresh) m.synced[r.key] = hashValue(r.value);
    for (const r of rows) if (!m.cursor || r.updated_at > m.cursor) m.cursor = r.updated_at;
    m.once = true; save();
    return first || fresh.length > 0; // hubo cambios: el estado se actualiza en el próximo render
  };
  const push = async () => {
    const m = meta.current; const cur = toRows(sRef.current); const out = []; const pend = {};
    for (const k in cur) if (m.synced[k] !== cur[k].hash) { out.push({ key: k, value: cur[k].value }); pend[k] = cur[k].hash; }
    for (const k in m.synced) if (k.startsWith("o:") && !cur[k] && m.synced[k] !== TOMB) { out.push({ key: k, value: { _del: true } }); pend[k] = TOMB; }
    if (!out.length) return;
    await pushRows(out);
    Object.assign(m.synced, pend); save();
  };
  const cycle = async () => {
    if (!cloudOn() || busy.current) return;
    busy.current = true;
    try { const changed = await pull(); if (!changed) await push(); /* si bajaron cambios, se sube después del render (sRef aún está viejo) */ setCloud({ status: "ok", err: "", at: Date.now() }); }
    catch (e) { setCloud((c) => ({ ...c, status: navigator.onLine ? "error" : "offline", err: String(e.message || e) })); }
    finally { busy.current = false; }
  };
  useEffect(() => { // lee config.json y recién ahí enciende la sincronización
    let dead = false;
    loadCloudConfig().then((v) => {
      if (dead || !v) return;
      const id = CLOUD.backend + "|" + CLOUD.url;
      if (meta.current.target !== id) { meta.current = { synced: {}, target: id }; save(); } // cambió de servidor: se parte de cero
      setCloud({ status: "syncing", err: "", at: 0 }); setOn(true);
    });
    return () => { dead = true; };
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    cycle();
    const id = setInterval(() => { if (document.visibilityState === "visible") cycle(); }, 3000);
    const kick = () => cycle();
    window.addEventListener("online", kick); window.addEventListener("focus", kick); document.addEventListener("visibilitychange", kick);
    return () => { clearInterval(id); window.removeEventListener("online", kick); window.removeEventListener("focus", kick); document.removeEventListener("visibilitychange", kick); };
  }, [on]);
  useEffect(() => { if (!on) return undefined; const t = setTimeout(cycle, 250); return () => clearTimeout(t); }, [s, on]);
  return cloud;
}

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [s, d] = useReducer(reducer, null, loadState);
  // sesión: por pestaña (sessionStorage) + opcional "mantener en este dispositivo" (localStorage)
  const [userId, setUserId] = useState(() => get("sessionStorage", "cf-user") || get("localStorage", "cf-device-user"));
  const cloud = useCloud(s, d);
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
    s, d, user, role, views, cloud,
    session: user ? { name: user.name, id: user.id } : null,
    login: (u, remember) => {
      setUserId(u.id); set("sessionStorage", "cf-user", u.id);
      if (remember) set("localStorage", "cf-device-user", u.id); else del("localStorage", "cf-device-user");
      d({ type: "USER_LOGIN", id: u.id });
    },
    logout: () => { setUserId(null); del("sessionStorage", "cf-user"); del("localStorage", "cf-device-user"); },
  }), [s, user, role, views, cloud]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
