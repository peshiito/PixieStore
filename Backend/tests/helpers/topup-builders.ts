import { Prisma, type ResellerTopup } from '../../src/generated/prisma/client.js';
import type { PayTransaction } from '../../src/integrations/binance/binance.types.js';
import { db } from './fake-topups-db.js';

/** Operación de Binance Pay de prueba (Kevin paga 20 USDT). */
export const tx = (o: Partial<PayTransaction> = {}): PayTransaction => ({
  ...{ transactionId: 'P_1111222233334444', orderId: '987654321012345678', time: Date.now() },
  ...{ amount: '20.00000000', currency: 'USDT', orderType: 'C2C', payerName: 'Kevin T' },
  ...o,
});

/** Carga informada por Kevin (20 USDT a $ 1250), guardada en la base falsa. */
export function claim(id: number, o: Partial<ResellerTopup> = {}): ResellerTopup {
  const t = {
    ...{ id, resellerId: 1, reference: '987654321012345678', rawReference: '9876 5432' },
    ...{ status: 'PENDING', expectedPayer: 'Kevin T', createdAt: new Date() },
    expectedUsdt: new Prisma.Decimal(20),
    usdRate: new Prisma.Decimal(1250),
    ...o,
  } as unknown as ResellerTopup;
  db.topups.push(t as never);
  return t;
}
