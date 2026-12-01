// Datos de ejemplo hasta que exista el backend (Etapa 3). No son precios reales.
export const PACKS = [
  { id: "110", amount: 110, price: 1200 },
  { id: "341", amount: 341, price: 3500 },
  { id: "572", amount: 572, price: 5800, popular: true },
  { id: "1166", amount: 1166, price: 11500 },
  { id: "2398", amount: 2398, price: 23000 },
  { id: "6160", amount: 6160, price: 57000 },
];

export const REVIEWS = [
  { id: 1, name: "Ale M.", stars: 5, pack: 110, text: "Me llegó en 2 minutos, re confiable. Ya es mi tercera compra." },
  { id: 2, name: "Juli R.", stars: 5, pack: 572, text: "Pagué con Chytapay y al toque tenía los diamantes en la cuenta." },
  { id: 3, name: "Sofi G.", stars: 5, pack: 341, text: "Me equivoqué de ID y me ayudaron por WhatsApp enseguida." },
  { id: 4, name: "Nico P.", stars: 4, pack: 1166, text: "Buenos precios y sin vueltas. Lo recomiendo." },
  { id: 5, name: "Tomi L.", stars: 5, pack: 2398, text: "La mejor página para cargar, rápida y simple." },
];

export const SAMPLE_ORDERS = [
  { code: "AB771-244", playerId: "1234567890", amount: 341, total: 3500, date: "12 nov", status: "entregado" },
  { code: "AB702-118", playerId: "1234567890", amount: 110, total: 1200, date: "28 oct", status: "entregado" },
  // Ejemplos de pedidos con problemas, para ver las pantallas de error
  { code: "AB805-331", playerId: "1234567890", amount: 572, total: 5800, date: "Hoy", status: "revision" },
  { code: "AB806-412", playerId: "1234567890", amount: 1166, total: 11500, date: "Hoy", status: "demorado" },
];

export const money = (n) => "$ " + n.toLocaleString("es-AR");
export const fmtAmount = (n) => n.toLocaleString("es-AR");
