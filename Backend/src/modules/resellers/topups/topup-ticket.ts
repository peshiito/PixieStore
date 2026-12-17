import type { PayTransaction } from '../../../integrations/binance/binance.types.js';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { normalizeReference } from './topup-reference.js';

/**
 * "Ticket" de una operación de Binance: se cobra UNA sola vez. Binance le da dos números (ID de
 * transacción y de orden) y cualquiera sirve para informarla. La marcan:
 * - el movimiento `binance:<número>` del saldo (referencia única en la base);
 * - la carga acreditada, que guarda los dos números (`binanceTxId` / `binanceOrderId`, únicos).
 */
export const ticketRef = (reference: string) => `binance:${reference}`;

/** Los números de una operación, normalizados: [ID de transacción, ID de orden]. */
export const txKeys = (t: Pick<PayTransaction, 'transactionId' | 'orderId'>) =>
  [t.transactionId, t.orderId ?? ''].map(normalizeReference).filter((k) => k.length >= 6);

/** ¿Ya se cobró la operación con este número? `exceptTopupId`: sin contar esa carga. */
export async function ticketUsed(reference: string, exceptTopupId?: number): Promise<boolean> {
  const [movement, topup] = await Promise.all([
    prisma.resellerMovement.findUnique({
      where: { reference: ticketRef(reference) },
      select: { id: true },
    }),
    prisma.resellerTopup.findFirst({
      where: {
        status: 'CREDITED',
        // `contains`: una carga acreditada a mano sin el número de Binance guarda el que informó el
        // revendedor (puede venir con dígitos de más); si lo contiene, es la misma operación.
        OR: [
          { binanceTxId: reference },
          { binanceOrderId: reference },
          { reference: { contains: reference } },
        ],
        ...(exceptTopupId && { id: { not: exceptTopupId } }),
      },
      select: { id: true },
    }),
  ]);
  return movement !== null || topup !== null;
}

export const alreadyCredited = () =>
  new AppError(409, 'CONFLICT', 'Esa operación de Binance ya se acreditó');
