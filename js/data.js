// Datos de demostración. Los precios están en CENTAVOS (8900 = $89.00 MXN)
// para evitar errores de redondeo al sumar, aplicar envío o impuestos.

export const DEMO = true; // muestra los PIN de prueba en la pantalla de acceso
export const ADMIN_PIN = '0000'; // SOLO DEMO: reemplazar por autenticación real (Firebase Auth)
export const MAX_QTY = 20; // máximo por producto

export const restaurants = [
  {
    id: 'r1',
    name: 'La Esquina Burger',
    type: 'Hamburguesas y snacks',
    zone: 'Centro',
    time: 25,
    emoji: '🍔',
    pin: '1111',
    whatsapp: '5213110000001', // formato internacional sin "+"; reemplazar por el real
    deliveryFee: 2500,
    hours: ['10:00', '23:00'],
    menu: [
      { id: 'b1', name: 'Hamburguesa clásica', desc: 'Carne, queso, lechuga y jitomate.', price: 8900, emoji: '🍔' },
      { id: 'b2', name: 'Hamburguesa especial', desc: 'Doble queso, tocino y aderezo de la casa.', price: 12500, emoji: '🍔' },
      { id: 'b3', name: 'Papas grandes', desc: 'Papas crujientes con sal.', price: 5500, emoji: '🍟' },
      { id: 'b4', name: 'Malteada', desc: 'Vainilla, chocolate o fresa.', price: 6500, emoji: '🥤' },
    ],
  },
  {
    id: 'r2',
    name: 'Tacos El Buen Sabor',
    type: 'Tacos y antojitos',
    zone: 'Las colonias',
    time: 20,
    emoji: '🌮',
    pin: '2222',
    whatsapp: '5213110000002',
    deliveryFee: 2000,
    hours: ['09:00', '23:30'],
    menu: [
      { id: 't1', name: 'Orden de 5 tacos', desc: 'Asada, pastor o pollo.', price: 9500, emoji: '🌮' },
      { id: 't2', name: 'Quesadilla', desc: 'Tortilla grande con queso.', price: 4800, emoji: '🫓' },
      { id: 't3', name: 'Agua fresca', desc: 'Medio litro, sabor del día.', price: 2800, emoji: '🥤' },
    ],
  },
  {
    id: 'r3',
    name: 'Pizzería La Rueda',
    type: 'Pizza y pastas',
    zone: 'Norte',
    time: 35,
    emoji: '🍕',
    pin: '3333',
    whatsapp: '5213110000003',
    deliveryFee: 3000,
    hours: ['12:00', '23:00'],
    menu: [
      { id: 'p1', name: 'Pizza mediana', desc: 'Pepperoni o hawaiana.', price: 15900, emoji: '🍕' },
      { id: 'p2', name: 'Pizza grande', desc: 'Hasta 3 ingredientes.', price: 21900, emoji: '🍕' },
      { id: 'p3', name: 'Pan de ajo', desc: 'Porción para compartir.', price: 5900, emoji: '🥖' },
    ],
  },
];

export const getRestaurant = (id) => restaurants.find((r) => r.id === id);
export const getProduct = (restaurantId, productId) =>
  getRestaurant(restaurantId)?.menu.find((p) => p.id === productId);
