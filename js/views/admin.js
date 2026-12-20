import { restaurants } from '../data.js';
import { esc, money, fmtDate, STATUS, ACTIVE } from '../utils.js';
import { getOrders, isPaused } from '../store.js';

export function admin() {
  const orders = getOrders();
  const valid = orders.filter((o) => o.status !== 'cancelled');
  const sales = valid.reduce((s, o) => s + o.total, 0);
  const active = orders.filter((o) => ACTIVE.includes(o.status)).length;
  const avg = valid.length ? Math.round(sales / valid.length) : 0;

  const rows = restaurants
    .map((r) => {
      const mine = valid.filter((o) => o.restaurantId === r.id);
      const paused = isPaused(r.id);
      return `<div class="panel restaurant">
        <div class="logo" aria-hidden="true">${r.emoji}</div>
        <div style="flex:1"><b>${esc(r.name)}</b>
          <div class="muted">${esc(r.type)} · ${esc(r.zone)} · ${mine.length} pedido${mine.length === 1 ? '' : 's'} · ${money(mine.reduce((s, o) => s + o.total, 0))}</div></div>
        <span class="${paused ? 'tag warn' : 'tag'}">${paused ? 'Pausado' : 'Activo'}</span>
        <button class="btn light" type="button" data-action="toggle-pause" data-id="${esc(r.id)}">${paused ? 'Reanudar' : 'Pausar'}</button>
      </div>`;
    })
    .join('');

  const recent = orders.slice(0, 10);

  return `
  <section class="hero"><div><h1>Administración</h1><p>Vista general de la plataforma y sus restaurantes.</p></div><div class="emoji" aria-hidden="true">📊</div></section>
  <div class="grid">
    <div class="panel"><div class="muted">Restaurantes</div><div class="price">${restaurants.length}</div></div>
    <div class="panel"><div class="muted">Pedidos totales</div><div class="price">${orders.length}</div></div>
    <div class="panel"><div class="muted">En curso</div><div class="price">${active}</div></div>
    <div class="panel"><div class="muted">Venta (sin cancelados)</div><div class="price">${money(sales)}</div></div>
    <div class="panel"><div class="muted">Ticket promedio</div><div class="price">${money(avg)}</div></div>
  </div>
  <h2 class="section-title">Restaurantes</h2>${rows}
  <div class="row wrap"><h2 class="section-title">Últimos pedidos</h2>
    <div class="actions">
      <button class="btn light" type="button" data-action="export-csv" ${orders.length ? '' : 'disabled'}>⬇ Exportar CSV</button>
      <button class="btn red" type="button" data-action="clear-orders" ${orders.length ? '' : 'disabled'}>Borrar pedidos demo</button>
    </div></div>
  ${
    recent.length
      ? `<div class="panel tablewrap"><table><thead><tr><th>#</th><th>Restaurante</th><th>Cliente</th><th>Estado</th><th>Total</th><th>Fecha</th></tr></thead><tbody>${recent
          .map(
            (o) => `<tr><td>${esc(o.code)}</td><td>${esc(o.restaurantName)}</td><td>${esc(o.customer)}</td>
              <td><span class="status ${o.status}">${STATUS[o.status].label}</span></td><td>${money(o.total)}</td><td>${fmtDate(o.createdAt)}</td></tr>`,
          )
          .join('')}</tbody></table></div>`
      : `<div class="panel empty">📭<h3>Sin pedidos todavía</h3></div>`
  }
  <p class="muted small">Esta administración usa un PIN de demostración. En producción debe protegerse con inicio de sesión real y permisos verificados en el servidor.</p>`;
}
