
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
  propietario: { label: "Panel propietaria", icon: "shield", group: "Gestión", path: "/propietario" },
  usuarios: { label: "Usuarios", icon: "key", group: "Gestión", path: "/usuarios" },
  permisos: { label: "Roles y permisos", icon: "users", group: "Gestión", path: "/roles" },
};

export const VIEW_KEYS = Object.keys(VIEWS);

export const ADMIN_ONLY = ["usuarios", "permisos"]; // solo administrador y propietaria
export const OWNER_ONLY = ["propietario"];           // solo la propietaria (super admin)

export const ASSIGNABLE = VIEW_KEYS.filter((v) => !ADMIN_ONLY.includes(v) && !OWNER_ONLY.includes(v));

// Módulos que la propietaria puede activar o desactivar para todo el negocio
export const MODULES = [
  { key: "garzon", label: "Garzón (pedidos por mesa)", desc: "Mesas, pedidos, cuenta y NFC." },
  { key: "cocina", label: "Cocina", desc: "Pantalla de pedidos de cocina." },
  { key: "bar", label: "Bar", desc: "Pantalla de pedidos de barra." },
  { key: "caja", label: "Caja", desc: "Venta rápida, cobro de cuentas y cierre." },
  { key: "buffet", label: "Buffet por peso", desc: "Cobro por kilo en caja (peso × precio por kilo)." },
  { key: "inventario", label: "Inventario", desc: "Stock, compras y mermas. Si se apaga, el stock no bloquea ventas." },
  { key: "menu", label: "Menú y recetas", desc: "Productos, precios y recetas." },
  { key: "combos", label: "Combos", desc: "Armado de combos." },
  { key: "mesas", label: "Mesas, zonas y NFC", desc: "Zonas, cocinas, links, QR y etiquetas NFC." },
  { key: "reportes", label: "Reportes", desc: "Ventas, utilidad y tiempos." },
  { key: "gastos", label: "Gastos y sueldos", desc: "Registro de gastos y sueldos." },
];
export const moduleOn = (modules, key) => !modules || modules[key] !== false;

export const DEVICES = ["Móvil", "Web", "Web / Tablet"];

export const SEED_ROLES = {
  owner: { label: "Propietaria (super admin)", device: "Web", locked: true, owner: true, views: VIEW_KEYS, desc: "Control total. Decide qué módulos tiene el administrador y administra todo el sistema." },
  superadmin: { label: "Administrador", device: "Web", locked: true, views: VIEW_KEYS, desc: "Administra el local: ventas, gastos, menú, usuarios y roles. Solo ve los módulos que la propietaria habilitó." },
  garzon: { label: "Garzón", device: "Móvil", views: ["garzon"], desc: "Toma pedidos por mesa, entrega lo que está listo y pide la cuenta." },
  cocina: { label: "Cocina", device: "Web / Tablet", views: ["cocina"], desc: "Ve solo los pedidos de cocina, agrupados por lotes." },
  bar: { label: "Bar", device: "Web / Tablet", views: ["bar"], desc: "Ve solo los pedidos de bebidas y barra." },
  caja: { label: "Caja", device: "Web", views: ["caja"], desc: "Venta rápida (papas, galletas, helados), cobra las cuentas de las mesas y cierra caja." },
  inventario: { label: "Inventario", device: "Web", views: ["inventario"], desc: "Controla stock, ingresa compras y ajusta mermas." },
};

export const mkUser = (id, name, username, pin, roleId) => ({ id, name, username, pin, roleId, views: null, active: true, lastLogin: null });

export const SEED_USERS = [
  mkUser("u_owner", "Propietaria", "cami", "9999", "owner"),
  mkUser("u_admin", "Administrador", "admin", "1234", "superadmin"),
  mkUser("u_ana", "Ana", "ana", "1111", "garzon"),
  mkUser("u_pedro", "Pedro", "pedro", "2222", "garzon"),
  mkUser("u_cocina", "Cocina", "cocina", "3333", "cocina"),
  mkUser("u_bar", "Bar", "bar", "4444", "bar"),
  mkUser("u_caja", "Caja", "caja", "5555", "caja"),
  mkUser("u_bodega", "Bodega", "bodega", "6666", "inventario"),
];

export const DEMO_LOGINS = SEED_USERS.filter((u) => u.roleId !== "owner").map((u) => ({ username: u.username, pin: u.pin, roleId: u.roleId }));

export const homeOf = (views) => VIEW_KEYS.find((v) => views.includes(v)) || null;

export const isSuperRole = (roles, id) => !!(roles[id] && roles[id].locked);
export const isOwnerRole = (roles, id) => !!(roles[id] && roles[id].owner);

// vistas efectivas: propietaria = todo · administrador = todo lo habilitado · resto = las de su rol/usuario, menos módulos apagados
export function userViews(u, roles, modules) {
  const r = roles[u.roleId];
  if (!r) return [];
  if (r.owner) return VIEW_KEYS;
  const base = r.locked ? VIEW_KEYS.filter((v) => !OWNER_ONLY.includes(v)) : (u.views || r.views).filter((v) => ASSIGNABLE.includes(v));
  return base.filter((v) => moduleOn(modules, v));
}

export const hasAdmin = (st) => st.users.some((u) => u.active && isSuperRole(st.roles, u.roleId));
export const hasOwner = (st) => st.users.some((u) => u.active && isOwnerRole(st.roles, u.roleId));

export const guardAdmins = (prev, next) => (hasAdmin(next) && hasOwner(next) ? next : prev); // nunca dejar el sistema sin propietaria ni administrador activos

export const EXP_CATS = ["Sueldos", "Arriendo", "Servicios básicos", "Marketing", "Mantención", "Impuestos", "Otros"];

export const PAY = ["Efectivo", "Tarjeta", "Transferencia"];

/* ---------- datos de ejemplo ---------- */

export const shortView = (v) => VIEWS[v].label.replace(" (móvil)", "");

export const DEFAULT_TABLES = Array.from({ length: 12 }, (_, i) => i + 1);

// zonas (cada una atendida por una cocina) y cocinas
export const DEFAULT_KITCHENS = [{ id: "k1", name: "Cocina restaurante" }, { id: "k2", name: "Cocina gelatería" }];
export const DEFAULT_ZONES = [
  { id: "rest", name: "Restaurante", kitchen: "k1" },
  { id: "terr", name: "Terraza", kitchen: "k1" },
  { id: "gela", name: "Gelatería", kitchen: "k2" },
];
export const DEFAULT_TABLE_ZONES = Object.fromEntries(DEFAULT_TABLES.map((n) => [n, n <= 6 ? "rest" : n <= 9 ? "terr" : "gela"]));
export const DEFAULT_BUFFET = { pricePerKg: 14900 };
