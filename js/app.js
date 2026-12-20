import { restaurants, getRestaurant, getProduct, ADMIN_PIN, MAX_QTY } from './data.js';
import { csvCell, normalizePhone, fmtDate } from './utils.js';
import * as store from './store.js';
import * as C from './views/client.js';
import { kitchen, loginView, ticketHTML } from './views/kitchen.js';
import { admin } from './views/admin.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');

// ---------- Sesión (solo demo; en producción usar Firebase Auth) ----------
const loadSession = () => {
  try {
    const s = JSON.parse(sessionStorage.getItem('mesago-session'));
    if (s?.role === 'admin') return { role: 'admin' };
    if (s?.role === 'kitchen' && getRestaurant(s.restaurantId)) return s;
  } catch {}
  return null;
};
const saveSession = (s) => {
  try {
    s ? sessionStorage.setItem('mesago-session', JSON.stringify(s)) : sessionStorage.removeItem('mesago-session');
  } catch {}
};

// ---------- Estado ----------
const profile = store.getProfile();
const state = {
  view: 'home',
  restaurantId: null,
  cart: { restaurantId: null, items: [] }, // items: { id, qty, note }
  form: { name: profile.name || '', phone: profile.phone || '', delivery: 'delivery', address: profile.address || '', notes: '' },
  formError: '',
  trackId: null,
  kFilter: 'active',
  sound: true,
  login: { restaurantId: restaurants[0].id, pin: '', error: '' },
  fails: 0,
  lockUntil: 0,
  session: loadSession(),
};

// ---------- Avisos y sonido ----------
function notify(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 2800);
}

let audioCtx;
function unlockAudio() {
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume?.();
  } catch {}
}
function beep() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  [880, 1175, 880].forEach((freq, i) => {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const at = t + i * 0.2;
    o.frequency.value = freq;
    o.connect(g);
    g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    o.start(at);
    o.stop(at + 0.2);
  });
}

// ---------- Render ----------
const NAV = [
  ['home', '🍽️', 'Pedir'],
  ['orders', '🛵', 'Mis pedidos'],
  ['kitchen', '🧾', 'Cocina'],
  ['admin', '📊', 'Admin'],
];
const navKey = (v) => (['menu', 'checkout'].includes(v) ? 'home' : v === 'track' ? 'orders' : v);

function header() {
  const cur = navKey(state.view);
  const activeMine = C.myOrders().filter((o) => ['new', 'prep', 'ready'].includes(o.status)).length;
  return `<header class="top">
    <div><div class="brand">mesa<span>go</span>.</div><div class="sub">Pide rico. Cocina organizada.</div></div>
    <nav class="nav" aria-label="Principal">${NAV.map(
      ([v, ico, label]) =>
        `<button type="button" class="btn light navbtn ${cur === v ? 'on' : ''}" data-action="nav" data-view="${v}" ${cur === v ? 'aria-current="page"' : ''}>
          <span aria-hidden="true">${ico}</span><span>${label}${v === 'orders' && activeMine ? ` <span class="cnt">${activeMine}</span>` : ''}</span></button>`,
    ).join('')}${
      state.session
        ? `<button type="button" class="btn light navbtn" data-action="logout"><span aria-hidden="true">🚪</span><span>Salir</span></button>`
        : ''
    }</nav>
  </header>`;
}

function body() {
  switch (state.view) {
    case 'menu': return C.menu(state);
    case 'checkout': return C.checkout(state);
    case 'orders': return C.orders();
    case 'track': return C.track(state);
    case 'kitchen': return state.session?.role === 'kitchen' ? kitchen(state) : loginView(state, 'kitchen');
    case 'admin': return state.session?.role === 'admin' ? admin() : loginView(state, 'admin');
    default: return C.home();
  }
}

let lastKey = null;
function render() {
  const y = window.scrollY;
  const key = [state.view, state.trackId, state.restaurantId].join(':');
  app.innerHTML = `<main class="shell">${header()}${body()}<div class="footer">MesaGo · Demo funcional en este dispositivo · MXN</div></main>`;
  window.scrollTo(0, key === lastKey ? y : 0);
  lastKey = key;
  updateTitle();
}

function updateTitle() {
  let n = 0;
  if (state.session?.role === 'kitchen')
    n = store.getOrders().filter((o) => o.restaurantId === state.session.restaurantId && o.status === 'new').length;
  document.title = `${n ? `(${n}) ` : ''}MesaGo — pedidos`;
}

function go(view) {
  state.view = view;
  state.formError = '';
  render();
}

const isTyping = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

// ---------- Carrito ----------
function changeQty(id, delta) {
  const r = getRestaurant(state.restaurantId);
  const p = getProduct(state.restaurantId, id);
  if (!r || !p || C.availability(r) !== 'open') return;
  if (state.cart.restaurantId !== r.id) state.cart = { restaurantId: r.id, items: [] };
  const item = state.cart.items.find((i) => i.id === id);
  if (!item && delta > 0) state.cart.items.push({ id, qty: 1, note: '' });
  else if (item) {
    item.qty = Math.min(MAX_QTY, item.qty + delta);
    if (item.qty <= 0) state.cart.items = state.cart.items.filter((i) => i.id !== id);
  }
  render();
}

// ---------- Pedido ----------
function fail(msg) {
  state.formError = msg;
  render();
}

function placeOrder() {
  const r = getRestaurant(state.cart.restaurantId);
  const f = state.form;
  if (!r || !state.cart.items.length) return fail('Tu carrito está vacío.');
  if (C.availability(r) !== 'open') return fail(`${r.name} no está recibiendo pedidos en este momento.`);
  const customer = f.name.trim().slice(0, 60);
  if (customer.length < 2) return fail('Escribe tu nombre.');
  const phone = normalizePhone(f.phone);
  if (!phone) return fail('Escribe un teléfono válido de 10 dígitos.');
  const address = f.address.trim().slice(0, 200);
  if (f.delivery === 'delivery' && address.length < 8) return fail('Escribe tu dirección completa (calle, número y colonia).');

  // Los precios SIEMPRE se recalculan desde el catálogo, nunca se confía en lo que trae el carrito.
  const items = state.cart.items
    .map((ci) => {
      const p = getProduct(r.id, ci.id);
      return p && { id: p.id, name: p.name, price: p.price, qty: Math.min(MAX_QTY, Math.max(1, ci.qty | 0)), note: (ci.note || '').trim().slice(0, 120) };
    })
    .filter(Boolean);
  if (!items.length) return fail('Tu carrito está vacío.');

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const deliveryFee = C.deliveryFee(r, f.delivery);
  const now = new Date().toISOString();
  const order = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    code: store.nextCode(),
    restaurantId: r.id,
    restaurantName: r.name,
    customer,
    phone,
    delivery: f.delivery === 'pickup' ? 'pickup' : 'delivery',
    address: f.delivery === 'pickup' ? '' : address,
    notes: f.notes.trim().slice(0, 300),
    items,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    payment: 'cash',
    status: 'new',
    createdAt: now,
    history: [{ status: 'new', at: now }],
  };
  if (!store.addOrder(order)) return fail('No se pudo guardar el pedido (almacenamiento lleno o bloqueado).');
  store.addMine(order.id);
  store.saveProfile({ name: customer, phone, address });
  syncKnown();
  state.cart = { restaurantId: null, items: [] };
  state.form.notes = '';
  state.formError = '';
  state.trackId = order.id;
  state.view = 'track';
  render();
  notify('¡Pedido enviado! El restaurante ya lo recibió.');
}

// ---------- Acceso ----------
function doLogin(role) {
  const now = Date.now();
  if (now < state.lockUntil) {
    state.login.error = `Demasiados intentos. Espera ${Math.ceil((state.lockUntil - now) / 1000)} s.`;
    return render();
  }
  const pin = state.login.pin.trim();
  const ok = role === 'admin' ? pin === ADMIN_PIN : getRestaurant(state.login.restaurantId)?.pin === pin;
  if (!ok) {
    if (++state.fails >= 5) {
      state.lockUntil = now + 30000;
      state.fails = 0;
    }
    state.login.error = 'PIN incorrecto.';
    state.login.pin = '';
    return render();
  }
  state.fails = 0;
  state.session = role === 'admin' ? { role: 'admin' } : { role: 'kitchen', restaurantId: state.login.restaurantId };
  saveSession(state.session);
  state.login.pin = '';
  state.login.error = '';
  render();
  notify('Sesión iniciada');
}

// ---------- Acciones (delegación de eventos) ----------
const canManage = (restaurantId) =>
  state.session?.role === 'admin' || (state.session?.role === 'kitchen' && state.session.restaurantId === restaurantId);

function downloadCSV() {
  const head = ['Código', 'Fecha', 'Restaurante', 'Estado', 'Cliente', 'Teléfono', 'Entrega', 'Dirección', 'Productos', 'Subtotal', 'Envío', 'Total'];
  const peso = (c) => (c / 100).toFixed(2);
  const rows = store.getOrders().map((o) => [
    o.code, fmtDate(o.createdAt), o.restaurantName, o.status, o.customer, o.phone,
    o.delivery, o.address, o.items.map((i) => `${i.qty}x ${i.name}${i.note ? ` (${i.note})` : ''}`).join(' | '),
    peso(o.subtotal), peso(o.deliveryFee), peso(o.total),
  ]);
  const csv = '\ufeff' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `mesago-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const actions = {
  nav: ({ view }) => go(view),
  back: ({ view }) => go(view),
  'open-restaurant': ({ id }) => {
    const r = getRestaurant(id);
    if (!r || C.availability(r) !== 'open') return notify('Este restaurante no recibe pedidos ahora.');
    if (state.cart.items.length && state.cart.restaurantId !== id) {
      if (!confirm('Tu carrito tiene productos de otro restaurante. ¿Quieres vaciarlo y empezar uno nuevo?')) return;
      state.cart = { restaurantId: null, items: [] };
    }
    state.restaurantId = id;
    go('menu');
  },
  add: ({ id }) => changeQty(id, 1),
  dec: ({ id }) => changeQty(id, -1),
  'go-checkout': () => (state.cart.items.length ? go('checkout') : notify('Tu carrito está vacío.')),
  track: ({ id }) => {
    state.trackId = id;
    go('track');
  },
  'cancel-mine': ({ id }) => {
    const o = store.getOrders().find((x) => x.id === id);
    if (!o || !store.getMine().includes(id) || o.status !== 'new') return notify('Este pedido ya no se puede cancelar.');
    if (!confirm('¿Seguro que quieres cancelar tu pedido?')) return;
    store.updateStatus(id, 'cancelled', { cancelledBy: 'customer' });
    render();
    notify('Pedido cancelado');
  },
  logout: () => {
    state.session = null;
    saveSession(null);
    go('home');
  },
  kfilter: ({ value }) => {
    state.kFilter = value;
    render();
  },
  status: ({ id, value }) => {
    const o = store.getOrders().find((x) => x.id === id);
    if (!o || !canManage(o.restaurantId)) return;
    if (value === 'cancelled' && !confirm('¿Rechazar/cancelar este pedido? El cliente verá que fue cancelado.')) return;
    if (!store.updateStatus(id, value, value === 'cancelled' ? { cancelledBy: 'restaurant' } : {})) return notify('No se pudo cambiar el estado.');
    render();
    notify('Comanda actualizada');
  },
  print: ({ id }) => {
    const o = store.getOrders().find((x) => x.id === id);
    if (!o || !canManage(o.restaurantId)) return;
    $('#ticket').innerHTML = ticketHTML(o);
    window.print();
  },
  'toggle-pause': ({ id }) => {
    if (!canManage(id)) return;
    store.setPaused(id, !store.isPaused(id));
    render();
    notify(store.isPaused(id) ? 'Recepción de pedidos pausada' : 'Recepción de pedidos reanudada');
  },
  'toggle-sound': () => {
    state.sound = !state.sound;
    unlockAudio();
    if (state.sound) beep();
    render();
  },
  'export-csv': () => state.session?.role === 'admin' && downloadCSV(),
  'clear-orders': () => {
    if (state.session?.role !== 'admin') return;
    if (!confirm('¿Borrar TODOS los pedidos de demostración? No se puede deshacer.')) return;
    store.clearOrders();
    syncKnown();
    render();
    notify('Pedidos borrados');
  },
};

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  actions[el.dataset.action]?.({ ...el.dataset, el });
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target.dataset.form;
  if (form === 'order') placeOrder();
  else if (form === 'login') doLogin(e.target.dataset.role);
});

// Guardamos lo que se escribe en el estado: así un re-render nunca borra el formulario.
app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.field) state.form[t.dataset.field] = t.value;
  if (t.dataset.login) state.login[t.dataset.login] = t.value;
});
app.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.field === 'delivery') {
    state.form.delivery = t.value;
    render();
  }
  if (t.dataset.note) {
    const ci = state.cart.items.find((i) => i.id === t.dataset.note);
    if (ci) ci.note = t.value.slice(0, 120);
  }
});

// ---------- Sincronización entre pestañas + alerta de comanda nueva ----------
let knownIds = new Set(store.getOrders().map((o) => o.id));
const syncKnown = () => (knownIds = new Set(store.getOrders().map((o) => o.id)));

function checkNewOrders() {
  const fresh = store.getOrders().filter((o) => !knownIds.has(o.id));
  syncKnown();
  if (state.session?.role !== 'kitchen') return;
  const mine = fresh.filter((o) => o.restaurantId === state.session.restaurantId && o.status === 'new');
  if (mine.length) {
    notify(`🔔 Nueva comanda #${mine[0].code}`);
    if (state.sound) beep();
  }
}

window.addEventListener('storage', (e) => {
  if (e.key && !e.key.startsWith('mesago-')) return;
  checkNewOrders();
  if (!isTyping()) render();
  else updateTitle();
});

// Refresca tiempos y estados cada 30 s mientras no se esté escribiendo
setInterval(() => {
  if (['kitchen', 'track', 'orders', 'home'].includes(state.view) && !isTyping() && !document.hidden) render();
}, 30000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !isTyping()) render();
});
document.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('afterprint', () => ($('#ticket').innerHTML = ''));

if ('serviceWorker' in navigator && location.protocol !== 'file:')
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

render();
