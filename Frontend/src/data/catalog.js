// Respaldo mientras cargan los paquetes del servidor (GET /api/packages). Precios de ejemplo.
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


export const money = (n) => "$ " + n.toLocaleString("es-AR");
export const fmtAmount = (n) => n.toLocaleString("es-AR");
