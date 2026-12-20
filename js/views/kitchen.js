import { restaurants, getRestaurant, DEMO } from '../data.js';
import { esc, money, fmtDate, fmtPhone, STATUS, ACTIVE } from '../utils.js';
import { getOrders, isPaused } from '../store.js';

// ---------- Acceso por PIN (demo) ----------
export function loginView(state, role) {
  const isAdmin = role === 'admin';
  const l = state.login;
  return `<section class="panel login">
    <div class="emoji big" aria-hidden="true">${isAdmin ? '📊' : '🧾'}</div>
    <h2>${isAdmin ? 'Acceso de administración' : 'Acceso al panel del restaurante'}</h2>
    <p class="muted">Ingresa tu PIN para continuar.</p>
    <form data-form="login" data-role="${role}" novalidate>
      ${
        isAdmin
          ? ''
          : `<label class="label" for="lg-rest">Restaurante</label>
             <select id="lg-rest" class="field" data-login="restaurantId">${restaurants
               .map((r) => `<option value="${esc(r.id)}" ${r.id === l.restaurantId ? 'selected' : ''}>${esc(r.name)}</option>`)
               .join('')}</select>`
      }
      <label class="label" for="lg-pin">PIN</label>
      <input id="lg-pin" class="field" type="password" inputmode="numeric" autocomplete="off" maxlength="8" data-login="pin" value="${esc(l.pin)}">
      ${l.error ? `<div class="alert" role="alert">${esc(l.error)}</div>` : ''}
      <button class="btn orange" type="submit">Entrar</button>
    </form>
    ${
      DEMO
        ? `<p class="muted small">Modo demo — ${
            isAdmin
              ? 'PIN de administración: 0000.'
              : restaurants.map((r) => `${esc(r.name)}: ${esc(r.pin)}`).join(' · ')
          }</p>`
        : ''
    }
  </section>`;
}

// ---------- Panel de cocina ----------
export function kitchen(state) {
  const r = getRestaurant(state.session.restaurantId);
  const all = getOrders().filter((o) => o.restaurantId === r.id);
  const act = all.filter((o) => ACTIVE.includes(o.status));
  const count = (s) => act.filter((o) => o.status === s).length;
  const f = state.kFilter;
  const list = (f === 'history' ? all.filter((o) => !ACTIVE.includes(o.status)) : f === 'active' ? act : act.filter((o) => o.status === f))
    .slice()
    .sort((a, b) => (f === 'history' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)));
  const tabs = [
    ['active', 'Todos', act.length],
    ['new', 'Nuevos', count('new')],
    ['prep', 'Preparando', count('prep')],
    ['ready', 'Listos', count('ready')],
    ['history', 'Historial', null],
  ];
  const paused = isPaused(r.id);

  return `
  <section class="hero">
    <div><h1>Centro de comandas</h1><p>${esc(r.name)} · ${act.length} pedido${act.length === 1 ? '' : 's'} activo${act.length === 1 ? '' : 's'}</p></div>
    <div class="emoji" aria-hidden="true">🧾</div>
  </section>
  <div class="toolbar">
    <button class="btn ${paused ? 'red' : 'light'}" type="button" data-action="toggle-pause" data-id="${esc(r.id)}">
      ${paused ? '⏸ Pedidos pausados — reanudar' : 'Pausar recepción de pedidos'}</button>
    <button class="btn light" type="button" data-action="toggle-sound" aria-pressed="${state.sound}">${state.sound ? '🔔 Sonido activado' : '🔕 Sonido desactivado'}</button>
  </div>
  <div class="tabs" role="tablist">${tabs
    .map(
      ([k, label, n]) =>
        `<button class="btn light tab ${f === k ? 'active' : ''}" type="button" role="tab" aria-selected="${f === k}" data-action="kfilter" data-value="${k}">${label}${n === null ? '' : ` <span class="cnt">${n}</span>`}</button>`,
    )
    .join('')}</div>
  ${
    list.length
      ? `<div class="grid">${list.map(orderCard).join('')}</div>`
      : `<div class="panel empty">🍽️<h3>No hay comandas en esta vista</h3><p>Los pedidos nuevos aparecerán aquí automáticamente.</p></div>`
  }
  <p class="muted small">Demo: los pedidos se comparten entre pestañas del mismo navegador. Para recibirlos en otros dispositivos se conecta Firebase (ver README).</p>`;
}

function orderCard(o) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(o.createdAt).getTime()) / 60000));
  const buttons =
    {
      new: [['prep', 'Aceptar y preparar', 'orange'], ['cancelled', 'Rechazar', 'red']],
      prep: [['ready', 'Marcar listo', 'green'], ['cancelled', 'Cancelar', 'light']],
      ready: [['done', o.delivery === 'pickup' ? 'Entregado al cliente' : 'Entregado', 'light']],
    }[o.status] || [];

  return `<article class="panel order ${o.status}">
    <div class="row">
      <div><span class="status ${o.status}">${STATUS[o.status].label}</span>
        <h3 style="margin-top:9px">Comanda #${esc(o.code)}</h3>
        <p class="muted">${fmtDate(o.createdAt)}${ACTIVE.includes(o.status) ? ` · hace ${mins} min` : ''}</p></div>
      <b class="price">${money(o.total)}</b>
    </div>
    <hr class="sep">
    <b>${esc(o.customer)} · ${esc(fmtPhone(o.phone))}</b>
    <p class="muted">${o.delivery === 'pickup' ? 'Recoge en local' : 'Domicilio: ' + esc(o.address)}</p>
    <div class="orderitems">${o.items
      .map((i) => `${i.qty} × ${esc(i.name)} — ${money(i.qty * i.price)}${i.note ? `<br><span class="itemnote">↳ ${esc(i.note)}</span>` : ''}`)
      .join('<br>')}</div>
    ${o.notes ? `<p class="muted"><b>Nota:</b> ${esc(o.notes)}</p>` : ''}
    <div class="row wrap" style="margin-top:14px">
      <span class="pill">${o.delivery === 'pickup' ? 'PARA RECOGER' : 'A DOMICILIO'} · EFECTIVO</span>
      <div class="actions">
        <button class="btn light" type="button" data-action="print" data-id="${esc(o.id)}" aria-label="Imprimir comanda ${esc(o.code)}">🖨️</button>
        ${buttons
          .map(([to, label, cls]) => `<button class="btn ${cls}" type="button" data-action="status" data-id="${esc(o.id)}" data-value="${to}">${label}</button>`)
          .join('')}
      </div>
    </div>
  </article>`;
}

// ---------- Ticket para imprimir ----------
export function ticketHTML(o) {
  const line = (a, b) => `<div class="tl"><span>${a}</span><span>${b}</span></div>`;
  return `<h2>${esc(o.restaurantName)}</h2>
  <p>Comanda #${esc(o.code)} · ${fmtDate(o.createdAt)}</p><hr>
  ${o.items
    .map((i) => line(`${i.qty} × ${esc(i.name)}`, money(i.qty * i.price)) + (i.note ? `<div class="tn">↳ ${esc(i.note)}</div>` : ''))
    .join('')}<hr>
  ${line('Subtotal', money(o.subtotal))}${o.deliveryFee ? line('Envío', money(o.deliveryFee)) : ''}${line('<b>Total</b>', `<b>${money(o.total)}</b>`)}<hr>
  <p><b>${o.delivery === 'pickup' ? 'PARA RECOGER' : 'A DOMICILIO'}</b> · Pago en efectivo</p>
  <p>${esc(o.customer)} · ${esc(fmtPhone(o.phone))}</p>
  ${o.delivery === 'delivery' ? `<p>${esc(o.address)}</p>` : ''}
  ${o.notes ? `<p>Nota: ${esc(o.notes)}</p>` : ''}`;
}
