// Utilidades compartidas

/** Escapa HTML. Úsalo en TODO texto que venga de un usuario antes de meterlo a innerHTML. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Formatea centavos como pesos mexicanos. */
export const money = (cents) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format((Number(cents) || 0) / 100);

export const fmtDate = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
};

/** Devuelve 10 dígitos o null si el teléfono no es válido (acepta +52, espacios y guiones). */
export function normalizePhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('521')) d = d.slice(3);
  else if (d.length === 12 && d.startsWith('52')) d = d.slice(2);
  return /^\d{10}$/.test(d) ? d : null;
}

export const fmtPhone = (d) => String(d).replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

export const STATUS = {
  new: { label: 'NUEVA' },
  prep: { label: 'PREPARANDO' },
  ready: { label: 'LISTO' },
  done: { label: 'ENTREGADO' },
  cancelled: { label: 'CANCELADO' },
};
export const ACTIVE = ['new', 'prep', 'ready'];

/** ¿Está dentro del horario? Soporta horarios que cruzan la medianoche. */
export function isOpenNow([open, close], now = new Date()) {
  const toMin = (h) => {
    const [a, b] = h.split(':');
    return Number(a) * 60 + Number(b);
  };
  const o = toMin(open);
  const c = toMin(close);
  const m = now.getHours() * 60 + now.getMinutes();
  return o <= c ? m >= o && m < c : m >= o || m < c;
}

/** Celda CSV segura (comillas + protección contra inyección de fórmulas en Excel). */
export function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
