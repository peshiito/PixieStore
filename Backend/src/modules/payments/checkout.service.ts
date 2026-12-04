import { chyClient } from '../../integrations/chytapay/chy.factory.js';
import { ChyError } from '../../integrations/chytapay/chy.types.js';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { noteChytapay } from './chy-health.js';

/** Crea el cobro (checkout) del pedido: referenceId = código, mismo plazo que el pedido. */
export async function createCheckoutFor(order: {
  id: number;
  code: string;
  totalArs: number;
  diamonds: number;
}) {
  try {
    const pr = await chyClient.createCheckout({
      referenceId: order.code,
      amount: order.totalArs,
      description: `${order.diamonds} diamantes - Pixie y Eze`,
      expiresInMinutes: env.ORDER_PAY_MINUTES,
    });
    noteChytapay(true);
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentRequestId: pr.paymentRequestId },
    });
  } catch (err) {
    if (!(err instanceof ChyError)) throw err;
    if (err.kind === 'unavailable') noteChytapay(false);
    logger.error({ code: order.code, kind: err.kind }, 'No se pudo crear el cobro en Chytapay');
  }
}
