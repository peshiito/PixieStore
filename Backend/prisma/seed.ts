import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient, type OrderStatus } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env['DATABASE_URL'] ?? '') });

// Precios de EJEMPLO (los reales los define Ezequiel). JADH: "Freefire Automático" (63), provisorio
// hasta que JADH confirme cuál producto sirve para cuentas de Argentina (docs/jadhstore.md).
const PACKAGES = [
  { id: '110', diamonds: 110, priceArs: 1200, resellerPriceArs: 1000, jadhPackageId: 314 },
  { id: '341', diamonds: 341, priceArs: 3500, resellerPriceArs: 2950, jadhPackageId: 315 },
  {
    id: '572',
    diamonds: 572,
    priceArs: 5800,
    resellerPriceArs: 4900,
    jadhPackageId: 316,
    popular: true,
  },
  { id: '1166', diamonds: 1166, priceArs: 11500, resellerPriceArs: 9700, jadhPackageId: 317 },
  { id: '2398', diamonds: 2398, priceArs: 23000, resellerPriceArs: 19500, jadhPackageId: 318 },
  { id: '6160', diamonds: 6160, priceArs: 57000, resellerPriceArs: 48500, jadhPackageId: 319 },
];

// Pedidos de muestra para las pantallas de seguimiento y de error (ID de jugador de prueba).
const SAMPLES: { code: string; pack: string; status: OrderStatus; daysAgo: number }[] = [
  { code: 'AB771-244', pack: '341', status: 'ENTREGADO', daysAgo: 20 },
  { code: 'AB702-118', pack: '110', status: 'ENTREGADO', daysAgo: 35 },
  { code: 'AB805-331', pack: '572', status: 'REVISION', daysAgo: 0 },
  { code: 'AB806-412', pack: '1166', status: 'DEMORADO', daysAgo: 0 },
];

async function main(): Promise<void> {
  const production = process.env['NODE_ENV'] === 'production';
  for (const [i, p] of PACKAGES.entries()) {
    const { resellerPriceArs, ...rest } = p;
    const data = { ...rest, sortOrder: i, jadhProductId: 63, popular: p.popular ?? false };
    // El precio de revendedor de EJEMPLO solo al crear: nunca pisa el que puso Ezequiel.
    await prisma.package.upsert({
      where: { id: p.id },
      create: { ...data, resellerPriceArs },
      update: data,
    });
  }
  // Los pedidos de muestra nunca van a la base real.
  for (const s of production ? [] : SAMPLES) {
    const pack = PACKAGES.find((p) => p.id === s.pack);
    if (!pack) throw new Error(`Falta el paquete ${s.pack}`);
    const createdAt = new Date(Date.now() - s.daysAgo * 86_400_000);
    await prisma.order.upsert({
      where: { code: s.code },
      update: { status: s.status, isDemo: true },
      create: {
        code: s.code,
        name: 'Pedido de muestra',
        phone: '1100000000',
        playerId: '1234567890',
        diamonds: pack.diamonds,
        totalArs: pack.priceArs,
        status: s.status,
        isDemo: true,
        createdAt,
        paidAt: s.status === 'REVISION' ? null : createdAt,
        deliveredAt: s.status === 'ENTREGADO' ? createdAt : null,
        lines: { create: { packageId: pack.id, quantity: 1, unitArs: pack.priceArs } },
      },
    });
  }
}

await main();
await prisma.$disconnect();
