import { randomBytes } from 'node:crypto';
import { prisma } from '../../src/lib/prisma.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { demoCustomer } from './customers.js';
import { createOrder, type DemoOrder } from './order.js';
import type { Rng } from './random.js';
import { GOOD_REVIEWS, HELD_REVIEWS, REVOCATIONS } from './texts.js';

const minutesAgo = (min: number) => new Date(Date.now() - min * 60_000);

/** Tres pedidos para "Sin entregar": pago parcial, carga demorada y carga fallida. */
export async function createPending(rng: Rng, nextCode: () => string): Promise<void> {
  const who = demoCustomer(rng);
  const partial = await createOrder(rng, nextCode(), who, minutesAgo(25), 'REVISION');
  await prisma.payment.create({
    data: {
      orderId: partial.id,
      amountArs: 1000,
      kind: 'partial_payment',
      payer: 'CUIL …4821',
      webhookId: 'demo-partial',
    },
  });
  const cami = { ...who, name: 'Cami' };
  await createOrder(rng, nextCode(), cami, minutesAgo(40), 'DEMORADO', 'REVIEW');
  const lauti = { ...who, name: 'Lauti' };
  const failed = await createOrder(rng, nextCode(), lauti, minutesAgo(70), 'FALLIDO', 'FAILED');
  await prisma.providerOrder.updateMany({
    where: { orderId: failed.id },
    data: { lastError: 'Simulado: el proveedor rechazó la carga' },
  });
}

/** Reseñas sobre pedidos entregados (publicadas y dos para moderar) y arrepentimientos. */
export async function createFeedback(history: DemoOrder[]): Promise<number> {
  const delivered = history.filter((o) => o.status === 'ENTREGADO').reverse();
  const reviews = [
    ...GOOD_REVIEWS.map(([rating, text]) => ({ rating, text, status: 'PUBLISHED' as const })),
    ...HELD_REVIEWS.map(([rating, text, heldReason]) => ({
      ...{ rating, text, heldReason },
      status: 'HELD' as const,
    })),
  ];
  for (const [i, r] of reviews.entries()) {
    const o = delivered[i * 3];
    if (!o) break;
    const extra = { nick: o.nick, playerLast4: o.playerId.slice(-4), diamonds: o.diamonds };
    await prisma.review.create({ data: { ...r, ...extra, orderId: o.id } });
  }
  for (const [i, r] of REVOCATIONS.entries()) {
    const o = delivered[i * 5 + 1];
    if (!o) break;
    const code = `ARR-${randomBytes(3).toString('hex').toUpperCase()}`;
    const order = { orderCode: o.code, orderId: o.id, orderStatus: o.status };
    await prisma.revocationRequest.create({ data: { ...r, ...order, code } });
  }
  return reviews.length;
}

/** Dueño y ayudante. Contraseña de DEMO_PASSWORD o una al azar (solo se muestra en la consola). */
export async function createAdmins(): Promise<string> {
  const password = process.env['DEMO_PASSWORD'] ?? `demo-${randomBytes(6).toString('base64url')}`;
  const passwordHash = await hashPassword(password);
  await prisma.admin.create({
    data: { email: 'ezequiel@demo.pixie', name: 'Ezequiel', role: 'OWNER', passwordHash },
  });
  await prisma.admin.create({
    data: {
      ...{ email: 'ayudante@demo.pixie', name: 'Ayudante', role: 'STAFF', passwordHash },
      permissions: ['orders.view', 'reviews.manage'],
    },
  });
  return password;
}
