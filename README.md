# MesaGo — MVP de pedidos y comandas

Aplicación web adaptable (PWA) de demostración para una plataforma con varios restaurantes, entrega a domicilio o recoger, y pantalla de comandas.

## Ejecutar localmente
1. Instala Node.js 20 o superior.
2. En la carpeta del proyecto ejecuta `npx serve .` (o usa Live Server en VS Code).
3. Abre la URL local que indique el servidor.
4. Prueba: Pedir comida → restaurante → menú → carrito → confirmar. La comanda aparece en Panel restaurante.
5. Los pedidos demo se guardan en `localStorage` del navegador.

> Importante: esta entrega es un MVP navegable de demostración. Para operar públicamente con varios teléfonos y restaurantes hace falta conectar una base de datos en la nube, autenticación, reglas de acceso, notificaciones y despliegue. El almacenamiento local NO sincroniza dispositivos y no debe usarse como backend de producción.

## Arquitectura recomendada para producción
- Frontend: esta PWA.
- Backend: Firebase Authentication + Cloud Firestore.
- Colecciones: `users`, `restaurants`, `products`, `orders`, `restaurant_members`.
- Roles: `customer`, `restaurant_admin`, `kitchen`, `platform_admin`, `courier`.
- Pedido: `created → accepted → preparing → ready → picked_up/delivered` (o `cancelled`).
- Firestore listener: cada restaurante escucha únicamente pedidos con su `restaurantId`.
- Seguridad: el cliente solo crea pedidos; el personal solo consulta y actualiza pedidos de su restaurante; administración global con permisos verificados en backend.
- Pagos: comenzar con pago en efectivo al recibir/recoger. Integrar pasarela después.
- Entrega: inicialmente el restaurante administra entrega o cliente recoge. Repartidores y tracking GPS como fase posterior.

## Datos de prueba
Tres restaurantes ficticios y menús ilustrativos. Sustituye nombres, zonas, productos, precios y fotos antes de publicar.

## Pendientes antes de producción
1. Crear proyecto Firebase y configurar Authentication/Firestore.
2. Definir comisiones, tarifas de entrega, zonas y políticas de cancelación.
3. Añadir login y alta de restaurantes con aprobación.
4. Implementar notificaciones push y actualización en tiempo real.
5. Añadir cálculo de envío, horarios, impuestos y comprobantes.
6. Pruebas de seguridad, privacidad y carga.
