// Capa de datos. Hoy usa localStorage (demo, un solo dispositivo).
// Para producción, reemplaza las funciones de este archivo por llamadas a Firestore
// manteniendo la misma interfaz: el resto de la app no tendría que cambiar.

export const KEYS = {
  orders: 'mesago-orders-v2',
  paused: 'mesago-paused-v1',
  mine: 'mesago-mine-v1',
  seq: 'mesago-seq-v1',
  profile: 'mesago-profile-v1',
};

const STATUSES = ['new', 'prep', 'ready', 'done', 'cancelled'];
// Transiciones permitidas (se validan aquí, no solo en la interfaz)
const NEXT = { new: ['prep', 'cancelled'], prep: ['ready', 'cancelled'], ready: ['done'], done: [], cancelled: [] };
export const canMove = (from, to) => NEXT[from]?.includes(to) ?? false;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) ?? fallback);
  } catch {
    return fallback; // dato corrupto o almacenamiento bloqueado: no romper la app
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function sanitize(o) {
  return {
    ...o,
    id: String(o.id),
    code: String(o.code ?? ''),
    items: Array.isArray(o.items) ? o.items : [],
    history: Array.isArray(o.history) ? o.history : [],
    subtotal: Number(o.subtotal) || 0,
    deliveryFee: Number(o.deliveryFee) || 0,
    total: Number(o.total) || 0,
    status: STATUSES.includes(o.status) ? o.status : 'new',
    createdAt: o.createdAt || new Date(0).toISOString(),
  };
}

// ---------- Pedidos ----------
export function getOrders() {
  const v = read(KEYS.orders, []);
  return Array.isArray(v) ? v.filter((o) => o && typeof o === 'object' && o.id).map(sanitize) : [];
}
export function addOrder(order) {
  const all = getOrders();
  all.unshift(order);
  return write(KEYS.orders, all);
}
/** Cambia el estado leyendo primero lo último guardado (evita pisar cambios de otra pestaña). */
export function updateStatus(id, to, extra = {}) {
  const all = getOrders();
  const o = all.find((x) => x.id === id);
  if (!o || !canMove(o.status, to)) return false;
  o.status = to;
  Object.assign(o, extra);
  o.history.push({ status: to, at: new Date().toISOString() });
  return write(KEYS.orders, all);
}
export const clearOrders = () => write(KEYS.orders, []);

export function nextCode() {
  const n = (Number(read(KEYS.seq, 0)) || 0) + 1;
  write(KEYS.seq, n);
  return String(n).padStart(4, '0');
}

// ---------- Restaurantes pausados ----------
const pausedMap = () => {
  const v = read(KEYS.paused, {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
};
export const isPaused = (id) => !!pausedMap()[id];
export function setPaused(id, value) {
  const m = pausedMap();
  if (value) m[id] = true;
  else delete m[id];
  return write(KEYS.paused, m);
}

// ---------- Pedidos de este cliente ----------
export const getMine = () => {
  const v = read(KEYS.mine, []);
  return Array.isArray(v) ? v : [];
};
export function addMine(id) {
  const m = getMine();
  m.unshift(id);
  return write(KEYS.mine, m.slice(0, 50));
}

// ---------- Datos del cliente (para no volver a escribirlos) ----------
export const getProfile = () => {
  const v = read(KEYS.profile, {});
  return v && typeof v === 'object' ? v : {};
};
export const saveProfile = (p) => write(KEYS.profile, p);
