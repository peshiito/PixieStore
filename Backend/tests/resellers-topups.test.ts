import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma, type ResellerTopup } from '../src/generated/prisma/client.js';
import type { PayTransaction } from '../src/integrations/binance/binance.types.js';
import { extractReference } from '../src/modules/resellers/topups/topup-reference.js';
import { arsFor, topupProblem, usdtFor } from '../src/modules/resellers/topups/topup-rules.js';
import { db } from './helpers/fake-topups-db.js';

vi.mock('../src/lib/prisma.js', async () => ({
  prisma: (await import('./helpers/fake-topups-db.js')).fakePrisma,
}));
const { settleTopup } = await import('../src/modules/resellers/topups/topup-settle.js');
const { creditTopupManually } =
  await import('../src/modules/resellers/topups/topup-admin.service.js');

const tx = (o: Partial<PayTransaction> = {}): PayTransaction => ({
  ...{ transactionId: 'P_1111222233334444', orderId: '987654321012345678', time: Date.now() },
  ...{ amount: '20.00000000', currency: 'USDT', orderType: 'C2C', payerName: 'Kevin T' },
  ...o,
});
const facts = { createdAt: new Date(), expectedUsdt: 20, expectedPayer: 'kevin t', minUsdt: 8 };

function claim(id: number, o: Partial<ResellerTopup> = {}): ResellerTopup {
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

beforeEach(() => {
  db.topups = [];
  db.moves = [];
  db.balance = 0;
});

describe('reglas de las cargas por Binance', () => {
  it('pasa pesos a USDT para arriba y USDT a pesos con el dólar congelado', () => {
    expect(usdtFor(25_000, 1250)).toBe(20);
    expect(usdtFor(10_000, 1180)).toBe(8.48);
    expect(arsFor(20, 1250)).toBe(25_000);
  });

  it('encuentra el número aunque lo peguen con texto alrededor', () => {
    expect(extractReference('ID de orden: 9876 5432 1012 345678')).toBe('987654321012345678');
  });

  it('se acredita sola solo si pagó su cuenta, en USDT y el monto que dijo', () => {
    expect(topupProblem(facts, tx())).toBeNull();
    expect(topupProblem(facts, tx({ payerName: 'Otro' }))).toMatch(/otra cuenta/);
    expect(topupProblem(facts, tx({ amount: '15' }))).toMatch(/Llegaron 15,00/);
    expect(topupProblem(facts, tx({ currency: 'BTC' }))).toMatch(/BTC/);
    expect(topupProblem(facts, tx({ amount: '-20' }))).toMatch(/envío/);
    expect(topupProblem({ ...facts, minUsdt: 30 }, tx())).toMatch(/mínima/);
  });
});

describe('acreditar una carga', () => {
  it('bien: suma USDT × dólar congelado con el ticket de la operación', async () => {
    await settleTopup(claim(1), tx(), 10_000);
    expect(db.topups[0]).toMatchObject({ status: 'CREDITED', creditedArs: 25_000 });
    expect(db.balance).toBe(25_000);
    expect(db.moves[0]).toMatchObject({ reference: 'binance:P1111222233334444' });
  });

  it('la misma operación informada con el otro número no suma de nuevo', async () => {
    await settleTopup(claim(1), tx(), 10_000);
    await settleTopup(claim(2, { reference: 'P1111222233334444' }), tx(), 10_000);
    expect(db.topups[1]).toMatchObject({
      status: 'REVIEW',
      reason: expect.stringMatching(/ya se/),
    });
    expect(db.balance).toBe(25_000);
  });

  it('otra cuenta queda para revisar; Ezequiel la acredita una sola vez', async () => {
    await settleTopup(claim(1), tx({ payerName: 'Otro' }), 10_000);
    expect(db.topups[0]).toMatchObject({ status: 'REVIEW', payerName: 'Otro' });
    expect(db.balance).toBe(0);
    await creditTopupManually(1, 24_000, 7);
    await expect(creditTopupManually(1, 24_000, 7)).rejects.toThrow(/resolvió/);
    expect(db.balance).toBe(24_000);
    expect(db.topups[0]).toMatchObject({ status: 'CREDITED', resolvedById: 7 });
  });
});
