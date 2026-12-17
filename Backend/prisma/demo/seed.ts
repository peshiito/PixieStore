/* eslint-disable no-console -- script de terminal */
/**
 * Carga la base de la DEMO (pixie_demo) con datos inventados. Lo corre `npm run demo:reset` con
 * .env.demo: si hubiera una clave de JADH, env.ts no deja ni arrancar (DEMO_MODE=si).
 */
import { env } from '../../src/config/env.js';
import { prisma } from '../../src/lib/prisma.js';
import { PACKAGES } from './data.js';
import { createAdmins, createFeedback, createPending } from './extras.js';
import { createHistory } from './history.js';
import { createResellers } from './resellers.js';
import { createTopups } from './reseller-topups.js';
import { codeMaker, seeded } from './random.js';

if (!env.DEMO_MODE || !env.DATABASE_URL.includes('demo')) {
  throw new Error('Solo para la base de la demo: correr con npm run demo:reset');
}

const rng = seeded(20261208);
const nextCode = codeMaker(rng);

for (const [i, p] of PACKAGES.entries()) {
  const data = {
    ...{ id: p.id, diamonds: p.diamonds, priceArs: p.priceArs, jadhPackageId: p.jadhPackageId },
    ...{ sortOrder: i, jadhProductId: 63, jadhCostUsd: p.cost, popular: p.id === '572' },
  };
  await prisma.package.upsert({ where: { id: p.id }, create: data, update: data });
}

const settings = {
  fulfillment: { mode: 'AUTO' },
  usd_rate: { mode: 'manual', manual: 1420, auto: null },
  fees: { chytapayPercent: 3.5, chytapayFixedArs: 0 },
};
for (const [key, value] of Object.entries(settings)) {
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

const history = await createHistory(rng, nextCode);
await createPending(rng, nextCode);
const reviews = await createFeedback(history);
const password = await createAdmins();
const resellers = await createResellers(rng, nextCode, history, password);
await createTopups(rng, resellers);

console.log(`Demo lista: ${history.length + 3} pedidos y ${reviews} reseñas (todo inventado).`);
console.log(`Panel → ezequiel@demo.pixie (dueño) / ayudante@demo.pixie · contraseña: ${password}`);
console.log(`Portal de revendedores → ${resellers.join(' / ')} · misma contraseña`);
await prisma.$disconnect();
