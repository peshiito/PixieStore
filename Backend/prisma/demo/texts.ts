/** Textos INVENTADOS de reseñas y arrepentimientos de la demo. */

/** Reseñas publicadas (4–5 estrellas). */
export const GOOD_REVIEWS: [number, string][] = [
  [5, 'Me llegaron al toque, ni dos minutos. Ya es la tercera vez que compro.'],
  [5, 'Re fácil, pegué el ID, pagué con Mercado Pago y listo.'],
  [5, 'Los mejores precios que encontré, y te avisa todo el tiempo cómo va el pedido.'],
  [4, 'Tardó un ratito más de lo que pensaba pero llegaron todos.'],
  [5, 'Compré para mi hermano y le llegaron perfecto. Recomendado.'],
  [5, 'Excelente, rápido y seguro.'],
  [4, 'Muy buena la página, se entiende todo. Ojalá agreguen más paquetes.'],
  [5, 'Ya ni busco en otro lado, siempre acá.'],
  [5, 'Pagué y en un minuto los tenía. Diez puntos.'],
  [5, 'Atención de primera, me respondieron por WhatsApp enseguida.'],
  [4, 'Todo bien, llegó rápido.'],
  [5, 'Sin vueltas, la mejor tienda de diamantes.'],
];

/** Reseñas que quedan para moderar en el panel. */
export const HELD_REVIEWS: [number, string, string][] = [
  [2, 'Tardó como 20 minutos, pensé que no me llegaban.', '1 a 3 estrellas'],
  [3, 'Bien pero agreguenme a whatsapp 11 5555 0000 para avisarme ofertas', 'Teléfono en el texto'],
];

export const REVOCATIONS = [
  {
    name: 'Brenda',
    contact: 'brenda.demo@ejemplo.com',
    reason: 'Me equivoqué de paquete, quería el de 341.',
  },
  { name: 'Facu', contact: '11 0000 1234', reason: 'Compré dos veces sin querer.' },
];
