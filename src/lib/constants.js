
export const VIEWS = {
  reportes: { label: "Reportes", icon: "chart", group: "Gestión", path: "/reportes" },
  gastos: { label: "Gastos y sueldos", icon: "wallet", group: "Gestión", path: "/gastos" },
  menu: { label: "Menú y recetas", icon: "book", group: "Gestión", path: "/menu" },
  combos: { label: "Combos", icon: "tag", group: "Gestión", path: "/combos" },
  mesas: { label: "Mesas y NFC", icon: "nfc", group: "Gestión", path: "/mesas-nfc" },
  inventario: { label: "Inventario", icon: "box", group: "Operación", path: "/inventario" },
  garzon: { label: "Garzón (móvil)", icon: "clip", group: "Operación", path: "/mesas" },
  cocina: { label: "Cocina", icon: "flame", group: "Operación", path: "/cocina" },
  bar: { label: "Bar", icon: "cup", group: "Operación", path: "/bar" },
  caja: { label: "Caja", icon: "card", group: "Operación", path: "/caja" },
  usuarios: { label: "Usuarios", icon: "key", group: "Gestión", path: "/usuarios" },
  permisos: { label: "Roles y permisos", icon: "users", group: "Gestión", path: "/roles" },
};

export const VIEW_KEYS = Object.keys(VIEWS);

export const ADMIN_ONLY = ["usuarios", "permisos"]; // solo el super administrador las ve

export const ASSIGNABLE = VIEW_KEYS.filter((v) => !ADMIN_ONLY.includes(v));

export const DEVICES = ["Móvil", "Web", "Web / Tablet"];

export const SEED_ROLES = {
  superadmin: { label: "Super administrador", device: "Web", locked: true, views: VIEW_KEYS, desc: "Ve y controla todo: ventas, utilidades, gastos, menú, recetas, combos, inventario, usuarios y roles." },
  garzon: { label: "Garzón", device: "Móvil", views: ["garzon"], desc: "Toma pedidos por mesa, entrega lo que está listo y pide la cuenta." },
  cocina: { label: "Cocina", device: "Web / Tablet", views: ["cocina"], desc: "Ve solo los pedidos de cocina, agrupados por lotes." },
  bar: { label: "Bar", device: "Web / Tablet", views: ["bar"], desc: "Ve solo los pedidos de bebidas y barra." },
  caja: { label: "Caja", device: "Web", views: ["caja"], desc: "Venta rápida (papas, galletas, helados), cobra las cuentas de las mesas y cierra caja." },
  inventario: { label: "Inventario", device: "Web", views: ["inventario"], desc: "Controla stock, ingresa compras y ajusta mermas." },
};

export const mkUser = (id, name, username, pin, roleId) => ({ id, name, username, pin, roleId, views: null, active: true, lastLogin: null });

export const SEED_USERS = [
  mkUser("u_admin", "Administrador", "admin", "1234", "superadmin"),
  mkUser("u_ana", "Ana", "ana", "1111", "garzon"),
  mkUser("u_pedro", "Pedro", "pedro", "2222", "garzon"),
  mkUser("u_cocina", "Cocina", "cocina", "3333", "cocina"),
  mkUser("u_bar", "Bar", "bar", "4444", "bar"),
  mkUser("u_caja", "Caja", "caja", "5555", "caja"),
  mkUser("u_bodega", "Bodega", "bodega", "6666", "inventario"),
];

export const DEMO_LOGINS = SEED_USERS.map((u) => ({ username: u.username, pin: u.pin, roleId: u.roleId }));

export const homeOf = (views) => VIEW_KEYS.find((v) => views.includes(v)) || null;

export const isSuperRole = (roles, id) => !!(roles[id] && roles[id].locked);
// vistas efectivas: las propias del usuario si las personalizó, si no las de su rol

export function userViews(u, roles) {
  const r = roles[u.roleId];
  if (!r) return [];
  if (r.locked) return VIEW_KEYS;
  return (u.views || r.views).filter((v) => ASSIGNABLE.includes(v));
}

export const hasAdmin = (st) => st.users.some((u) => u.active && isSuperRole(st.roles, u.roleId));

export const guardAdmins = (prev, next) => (hasAdmin(next) ? next : prev); // nunca dejar el sistema sin super admin activo

export const EXP_CATS = ["Sueldos", "Arriendo", "Servicios básicos", "Marketing", "Mantención", "Impuestos", "Otros"];

export const PAY = ["Efectivo", "Tarjeta", "Transferencia"];

/* ---------- datos de ejemplo ---------- */

export const shortView = (v) => VIEWS[v].label.replace(" (móvil)", "");

export const DEFAULT_TABLES = Array.from({ length: 12 }, (_, i) => i + 1);
