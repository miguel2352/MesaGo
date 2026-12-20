import { restaurants, getRestaurant, getProduct } from '../data.js';
import { esc, money, fmtDate, fmtPhone, STATUS, ACTIVE, isOpenNow } from '../utils.js';
import { getOrders, getMine, isPaused } from '../store.js';

// ---------- Helpers de carrito ----------
export const availability = (r) => (isPaused(r.id) ? 'paused' : isOpenNow(r.hours) ? 'open' : 'closed');
const AV = { open: ['Abierto', 'tag'], paused: ['Pausado', 'tag warn'], closed: ['Cerrado', 'tag off'] };

export const cartCount = (c) => c.items.reduce((s, i) => s + i.qty, 0);
export const cartSubtotal = (c) =>
  c.items.reduce((s, i) => s + (getProduct(c.restaurantId, i.id)?.price || 0) * i.qty, 0);
export const deliveryFee = (r, mode) => (mode === 'delivery' ? r.deliveryFee : 0);

export const myOrders = () => {
  const ids = new Set(getMine());
  return getOrders().filter((o) => ids.has(o.id));
};

const backBtn = (view, label) =>
  `<button class="back" type="button" data-action="nav" data-view="${view}">← ${label}</button>`;

// ---------- Inicio ----------
export function home() {
  const active = myOrders().filter((o) => ACTIVE.includes(o.status));
  return `
  <section class="hero">
    <div><h1>Tu antojo,<br>a un pedido de distancia.</h1><p>Descubre restaurantes y pide para entregar o recoger.</p></div>
    <div class="emoji" aria-hidden="true">🍔</div>
  </section>
  ${
    active.length
      ? `<div class="banner" role="status"><div><b>Tienes ${active.length} pedido${active.length > 1 ? 's' : ''} en curso</b>
         <div class="small">Consulta el estado en cualquier momento.</div></div>
         <button class="btn orange" type="button" data-action="nav" data-view="orders">Ver pedidos</button></div>`
      : ''
  }
  <div class="row"><h2 class="section-title">Restaurantes disponibles</h2><span class="pill">${restaurants.length} opciones</span></div>
  <div class="grid">${restaurants.map(restaurantCard).join('')}</div>`;
}

function restaurantCard(r) {
  const av = availability(r);
  const [label, cls] = AV[av];
  return `<article class="card">
    <div class="foodimg" aria-hidden="true">${r.emoji}</div>
    <div class="cardbody">
      <div class="row"><h3>${esc(r.name)}</h3><span class="${cls}">${label}</span></div>
      <p class="muted">${esc(r.type)} · ${r.time} min · ${esc(r.zone)}</p>
      <p class="muted small">Horario ${esc(r.hours[0])}–${esc(r.hours[1])} · Envío ${money(r.deliveryFee)}</p>
      <button class="btn orange" type="button" data-action="open-restaurant" data-id="${esc(r.id)}" ${av === 'open' ? '' : 'disabled'}>
        ${av === 'open' ? 'Ver menú' : av === 'paused' ? 'No recibe pedidos ahora' : 'Cerrado por ahora'}
      </button>
    </div>
  </article>`;
}

// ---------- Menú ----------
export function menu(state) {
  const r = getRestaurant(state.restaurantId);
  if (!r) return home();
  const av = availability(r);
  const cart = state.cart;
  const count = cart.restaurantId === r.id ? cartCount(cart) : 0;
  const sub = cart.restaurantId === r.id ? cartSubtotal(cart) : 0;

  const products = r.menu
    .map((p) => {
      const ci = cart.restaurantId === r.id ? cart.items.find((i) => i.id === p.id) : null;
      const q = ci?.qty || 0;
      return `<article class="card">
        <div class="foodimg" aria-hidden="true">${p.emoji}</div>
        <div class="cardbody">
          <h3>${esc(p.name)}</h3>
          <p class="muted">${esc(p.desc)}</p>
          <div class="row">
            <span class="price">${money(p.price)}</span>
            <div class="qty">
              <button type="button" data-action="dec" data-id="${esc(p.id)}" aria-label="Quitar ${esc(p.name)}" ${q ? '' : 'disabled'}>−</button>
              <b aria-label="Cantidad">${q}</b>
              <button type="button" data-action="add" data-id="${esc(p.id)}" aria-label="Agregar ${esc(p.name)}" ${av === 'open' ? '' : 'disabled'}>+</button>
            </div>
          </div>
          ${
            q
              ? `<input class="field notefield" data-note="${esc(p.id)}" maxlength="120" placeholder="Nota (ej. sin cebolla)"
                  aria-label="Nota para ${esc(p.name)}" value="${esc(ci.note || '')}">`
              : ''
          }
        </div>
      </article>`;
    })
    .join('');

  return `
  ${backBtn('home', 'Restaurantes')}
  <section class="hero small-hero">
    <div><h1>${esc(r.name)}</h1><p>${esc(r.type)} · ${r.time} min · Envío ${money(r.deliveryFee)} · ${esc(r.hours[0])}–${esc(r.hours[1])}</p></div>
    <div class="emoji" aria-hidden="true">${r.emoji}</div>
  </section>
  ${av !== 'open' ? `<div class="alert" role="alert">Este restaurante no está recibiendo pedidos en este momento.</div>` : ''}
  <h2 class="section-title">Menú</h2>
  <div class="grid">${products}</div>
  ${
    count
      ? `<div class="cartbar"><div><b>${count} producto${count > 1 ? 's' : ''}</b><div class="small">${money(sub)}</div></div>
         <button class="btn orange" type="button" data-action="go-checkout">Continuar</button></div>`
      : ''
  }`;
}

// ---------- Checkout ----------
export function checkout(state) {
  const r = getRestaurant(state.cart.restaurantId);
  if (!r || !state.cart.items.length) return home();
  const f = state.form;
  const sub = cartSubtotal(state.cart);
  const fee = deliveryFee(r, f.delivery);
  const lines = state.cart.items
    .map((i) => {
      const p = getProduct(r.id, i.id);
      return p
        ? `<div class="line"><span>${i.qty} × ${esc(p.name)}${i.note ? `<br><span class="muted small">↳ ${esc(i.note)}</span>` : ''}</span><b>${money(p.price * i.qty)}</b></div>`
        : '';
    })
    .join('');

  return `
  ${backBtn('menu', 'Volver al menú')}
  <h2 class="section-title">Finalizar pedido · ${esc(r.name)}</h2>
  <div class="panel">${lines}
    <div class="totals">
      <div class="line"><span>Subtotal</span><span>${money(sub)}</span></div>
      <div class="line"><span>Envío</span><span>${f.delivery === 'delivery' ? money(fee) : 'Sin costo'}</span></div>
      <div class="line total"><span>Total</span><span>${money(sub + fee)}</span></div>
    </div>
    <p class="muted small">💵 Pago en efectivo al recibir o recoger. Tiempo estimado: ${r.time} min.</p>
  </div>
  <form class="panel" data-form="order" novalidate>
    <div class="two">
      <div><label class="label" for="f-name">Tu nombre</label>
        <input id="f-name" class="field" data-field="name" maxlength="60" autocomplete="name" placeholder="Nombre completo" value="${esc(f.name)}"></div>
      <div><label class="label" for="f-phone">Teléfono</label>
        <input id="f-phone" class="field" data-field="phone" type="tel" inputmode="tel" maxlength="18" autocomplete="tel" placeholder="10 dígitos" value="${esc(f.phone)}"></div>
    </div>
    <label class="label" for="f-delivery">¿Cómo quieres recibirlo?</label>
    <select id="f-delivery" class="field" data-field="delivery">
      <option value="delivery" ${f.delivery === 'delivery' ? 'selected' : ''}>Entrega a domicilio</option>
      <option value="pickup" ${f.delivery === 'pickup' ? 'selected' : ''}>Recoger en restaurante</option>
    </select>
    ${
      f.delivery === 'delivery'
        ? `<label class="label" for="f-address">Dirección de entrega</label>
           <input id="f-address" class="field" data-field="address" maxlength="200" autocomplete="street-address" placeholder="Calle, número, colonia y referencias" value="${esc(f.address)}">`
        : `<p class="muted">Recoge tu pedido en ${esc(r.name)}, zona ${esc(r.zone)}.</p>`
    }
    <label class="label" for="f-notes">Notas para el restaurante</label>
    <textarea id="f-notes" class="field" data-field="notes" maxlength="300" rows="2" placeholder="Indicaciones generales...">${esc(f.notes)}</textarea>
    ${state.formError ? `<div class="alert" role="alert">${esc(state.formError)}</div>` : ''}
    <div class="row"><b>Total: ${money(sub + fee)}</b><button class="btn green" type="submit">Confirmar pedido</button></div>
  </form>`;
}

// ---------- Mis pedidos ----------
export function orders() {
  const list = myOrders();
  return `
  <section class="hero small-hero"><div><h1>Mis pedidos</h1><p>Sigue el estado de lo que has pedido en este dispositivo.</p></div><div class="emoji" aria-hidden="true">🛵</div></section>
  ${
    list.length
      ? `<div class="grid">${list
          .map(
            (o) => `<article class="panel order ${o.status}">
              <div class="row"><span class="status ${o.status}">${STATUS[o.status].label}</span><b class="price">${money(o.total)}</b></div>
              <h3 style="margin:10px 0 2px">Pedido #${esc(o.code)}</h3>
              <p class="muted">${esc(o.restaurantName)} · ${fmtDate(o.createdAt)}</p>
              <button class="btn light" type="button" data-action="track" data-id="${esc(o.id)}">Ver seguimiento</button>
            </article>`,
          )
          .join('')}</div>`
      : `<div class="panel empty">🧾<h3>Aún no tienes pedidos</h3><p>Cuando hagas uno aparecerá aquí.</p>
         <button class="btn orange" type="button" data-action="nav" data-view="home">Pedir comida</button></div>`
  }`;
}

// ---------- Seguimiento ----------
const FLOW = ['new', 'prep', 'ready', 'done'];

function steps(o) {
  const labels = {
    new: 'Recibido',
    prep: 'Preparando',
    ready: o.delivery === 'pickup' ? 'Listo para recoger' : 'Listo para entregar',
    done: o.delivery === 'pickup' ? 'Recogido' : 'Entregado',
  };
  const idx = FLOW.indexOf(o.status);
  return `<ol class="steps">${FLOW.map((s, i) => {
    const cls = o.status === 'done' || i < idx ? 'done' : i === idx ? 'now' : '';
    return `<li class="${cls}"><span>${cls === 'done' ? '✓' : i + 1}</span>${labels[s]}</li>`;
  }).join('')}</ol>`;
}

export function waLink(o, r) {
  const text = [
    `Hola ${r.name}, soy ${o.customer}. Pedido #${o.code}:`,
    ...o.items.map((i) => `${i.qty} × ${i.name}${i.note ? ` (${i.note})` : ''}`),
    `Total: ${money(o.total)} (efectivo)`,
    o.delivery === 'pickup' ? 'Paso a recoger.' : `Entrega en: ${o.address}`,
  ].join('\n');
  return `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function track(state) {
  const o = getOrders().find((x) => x.id === state.trackId);
  if (!o)
    return `${backBtn('orders', 'Mis pedidos')}<div class="panel empty">🔍<h3>No encontramos este pedido</h3></div>`;
  const r = getRestaurant(o.restaurantId);
  const cancelled = o.status === 'cancelled';
  return `
  ${backBtn('orders', 'Mis pedidos')}
  <section class="panel">
    <div class="row"><div><span class="status ${o.status}">${STATUS[o.status].label}</span>
      <h2 style="margin:10px 0 2px">Pedido #${esc(o.code)}</h2>
      <p class="muted">${esc(o.restaurantName)} · ${fmtDate(o.createdAt)}</p></div>
      <b class="price">${money(o.total)}</b></div>
    ${
      cancelled
        ? `<div class="alert" role="alert">${o.cancelledBy === 'customer' ? 'Cancelaste este pedido.' : 'El restaurante no pudo atender este pedido.'} Puedes intentar con otro restaurante.</div>`
        : steps(o)
    }
    <hr class="sep">
    <div class="orderitems">${o.items
      .map((i) => `${i.qty} × ${esc(i.name)} — ${money(i.qty * i.price)}${i.note ? `<br><span class="small">↳ ${esc(i.note)}</span>` : ''}`)
      .join('<br>')}</div>
    <div class="totals">
      <div class="line"><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
      <div class="line"><span>Envío</span><span>${o.deliveryFee ? money(o.deliveryFee) : 'Sin costo'}</span></div>
      <div class="line total"><span>Total en efectivo</span><span>${money(o.total)}</span></div>
    </div>
    <p class="muted">${o.delivery === 'pickup' ? 'Recoges en el restaurante' : 'Entrega en: ' + esc(o.address)} · ${esc(fmtPhone(o.phone))}</p>
    ${o.notes ? `<p class="muted"><b>Nota:</b> ${esc(o.notes)}</p>` : ''}
    <div class="actions">
      ${r?.whatsapp ? `<a class="btn green" href="${esc(waLink(o, r))}" target="_blank" rel="noopener">Avisar por WhatsApp</a>` : ''}
      ${o.status === 'new' ? `<button class="btn red" type="button" data-action="cancel-mine" data-id="${esc(o.id)}">Cancelar pedido</button>` : ''}
    </div>
    ${o.status === 'new' ? '<p class="muted small">Solo puedes cancelar mientras el restaurante no lo haya aceptado.</p>' : ''}
  </section>`;
}
