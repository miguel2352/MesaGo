# MesaGo — MVP de pedidos y comandas (v2)

Aplicación web adaptable (PWA) de demostración para una plataforma con varios restaurantes: el cliente pide para entrega o para recoger, el restaurante recibe la comanda y la va moviendo de estado, y un administrador ve el panorama general.

## Ejecutar localmente

1. Instala Node.js 20 o superior.
2. En la carpeta del proyecto: `npx serve .` (o Live Server en VS Code).
3. Abre la URL local que indique el servidor.

> Debe abrirse desde un servidor (`http://localhost`), no con doble clic al `index.html`, porque usa módulos ES.

### Probar el flujo completo
1. **Pedir** → elige un restaurante → agrega productos (con nota opcional) → Continuar → llena tus datos → Confirmar.
2. Verás la pantalla de **seguimiento** del pedido (y puedes avisar por WhatsApp o cancelar mientras esté "Nueva").
3. Abre otra pestaña en la misma dirección → **Cocina** → entra con el PIN del restaurante → la comanda aparece (con sonido). Acepta, marca lista, entrega, o imprime el ticket.
4. En la pestaña del cliente, el estado se actualiza solo.
5. **Admin** (PIN `0000`): métricas, pausar restaurantes, exportar CSV, borrar pedidos de prueba.

PIN de demostración: La Esquina Burger `1111` · Tacos El Buen Sabor `2222` · Pizzería La Rueda `3333`.

## Qué incluye esta versión

- Menú por restaurante con vista propia, notas por producto y carrito protegido (avisa antes de vaciarlo al cambiar de restaurante).
- Horarios de apertura y botón para **pausar** la recepción de pedidos.
- Costo de envío por restaurante, pago en efectivo, total claro antes de confirmar.
- Seguimiento del pedido para el cliente, historial en "Mis pedidos" y cancelación mientras no sea aceptado.
- Botón **"Avisar por WhatsApp"** con el resumen del pedido.
- Panel de cocina filtrado por restaurante, con alerta sonora, tiempo transcurrido, rechazo/cancelación e **impresión de comanda** (ticket de 72 mm).
- Administración con métricas y exportación a CSV.
- Sincronización entre pestañas del mismo navegador.
- Seguridad básica del frontend: todo texto del usuario se escapa (anti-XSS), precios recalculados desde el catálogo, transiciones de estado validadas, límite de intentos de PIN, CSV protegido contra inyección de fórmulas.
- Dinero en **centavos** (enteros) para evitar errores de redondeo.
- PWA instalable (íconos incluidos) y service worker "red primero" con versión de caché.

## Estructura

```
index.html
styles.css
manifest.webmanifest
sw.js                 ← cambia VERSION en cada publicación
icons/
js/
  app.js              ← estado, eventos, acciones
  data.js             ← restaurantes y menús (centavos), PIN demo
  store.js            ← capa de datos (hoy localStorage; aquí se conecta Firebase)
  utils.js            ← esc(), money(), teléfono, horarios, CSV
  views/
    client.js  kitchen.js  admin.js
```

## Antes de usarlo con clientes reales

> Esta entrega sigue siendo una **demo**. `localStorage` NO sincroniza dispositivos y los PIN están en el código del navegador: cualquiera puede leerlos.

1. **Backend:** crear proyecto Firebase (Authentication + Cloud Firestore) y reescribir `js/store.js` con `onSnapshot` para tiempo real, manteniendo las mismas funciones.
2. **Autenticación real** con roles (`customer`, `restaurant_admin`, `kitchen`, `platform_admin`) y reglas de Firestore: el cliente solo crea pedidos; el personal solo lee y actualiza los de su restaurante.
3. **Validación en servidor** (Cloud Functions): recalcular totales, validar transiciones de estado y limitar spam (App Check / reCAPTCHA).
4. Sustituir en `js/data.js` los restaurantes, precios, horarios, zonas y **números de WhatsApp** (los actuales son ficticios).
5. Notificaciones push, cálculo de envío por zona, impuestos/comprobantes y pasarela de pago.
6. Aviso de privacidad y política de retención de datos personales (nombre, teléfono, dirección) conforme a la LFPDPPP.
7. Pruebas de seguridad, privacidad y carga.

Arquitectura de referencia: colecciones `users`, `restaurants`, `products`, `orders`, `restaurant_members`; estados `new → prep → ready → done` (o `cancelled`).

## Notas
- Las fuentes son las del sistema, para que cargue rápido y funcione sin conexión. Si quieres una tipografía propia, autoalójala en `fonts/` y declárala con `@font-face`.
- Al publicar cambios, sube `VERSION` en `sw.js` para que los usuarios reciban la versión nueva.
