import { prisma } from '../../src/lib/prisma.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { PACKAGES } from './data.js';
import type { DemoOrder } from './order.js';
import { RESELLER_PRICE, buy, type Ctx } from './reseller-orders.js';
import { topup } from './reseller-wallet.js';
import type { Rng } from './random.js';

/** Revendedores INVENTADOS de la demo: uno grande, uno chico y uno con algo "para mirar". */
const PEOPLE = [
  { username: 'kevin.recargas', name: 'Kevin Torres', whatsapp: '1150001111', orders: 22 },
  { username: 'romi.store', name: 'Romi Store', whatsapp: '1150002222', orders: 12 },
  { username: 'lucho.gamer', name: 'Lucho Gamer', whatsapp: '1150003333', orders: 8 },
];
const DAY = 86_400_000;
// Binance ID inventado: en la demo el portal muestra el paso a paso de Binance.
const DEMO_SETTINGS = { minTopupArs: 10_000, binancePay: '100200300' };

/** Precios de revendedor, 3 cuentas con cargas y unas 40 compras en los últimos 45 días. */
/** `secret` = la misma contraseña de la demo que el panel (DEMO_PASSWORD o al azar). */
export async function createResellers(
  rng: Rng,
  nextCode: () => string,
  history: DemoOrder[],
  secret: string,
) {
  for (const p of PACKAGES)
    await prisma.package.update({
      where: { id: p.id },
      data: { resellerPriceArs: RESELLER_PRICE[p.id] ?? null },
    });
  await prisma.setting.upsert({
    where: { key: 'resellers' },
    create: { key: 'resellers', value: DEMO_SETTINGS },
    update: { value: DEMO_SETTINGS },
  });
  const owner = await prisma.admin.findFirstOrThrow({ where: { role: 'OWNER' } });
  const ctx: Ctx = { rng, nextCode, adminId: owner.id, storeIds: history.map((o) => o.playerId) };
  const password = await hashPassword(secret);
  for (const [i, p] of PEOPLE.entries()) {
    const r = await prisma.reseller.create({
      data: {
        ...{ username: p.username, name: p.name, whatsapp: p.whatsapp, passwordHash: password },
        ...{ mustChangePassword: false, createdById: owner.id, lastLoginAt: new Date() },
      },
    });
    const start = new Date(Date.now() - (44 - i * 6) * DAY);
    await topup(r.id, owner.id, start, 30_000 - i * 10_000);
    const ids = Array.from({ length: 4 }, () => `5${rng.int(10_000_000, 99_999_999)}`);
    // Fechas en orden: el saldo y los movimientos quedan como en la vida real.
    const times = Array.from(
      { length: p.orders },
      () => new Date(start.getTime() + rng.int(1, 40 - i * 6) * DAY + rng.int(0, 600) * 60_000),
    )
      .filter((d) => d.getTime() < Date.now())
      .sort((a, b) => a.getTime() - b.getTime());
    for (const [n, at] of times.entries()) {
      // Lucho: varios de sus IDs también compran en la tienda ("Para mirar").
      const playerId = i === 2 && n % 2 === 0 ? rng.pick(ctx.storeIds) : rng.pick(ids);
      await buy(ctx, r, at, playerId);
    }
  }
  return PEOPLE.map((p) => p.username);
}
