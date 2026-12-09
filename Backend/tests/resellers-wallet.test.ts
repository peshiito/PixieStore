import { describe, expect, it } from 'vitest';
import type { Prisma } from '../src/generated/prisma/client.js';
import { applyMovement } from '../src/modules/resellers/wallet/wallet.service.js';
import {
  nextBalance,
  usdtReference,
  walletMismatches,
} from '../src/modules/resellers/wallet/wallet.rules.js';

type Upd = { balanceArs?: { gte: number }; active?: boolean };
type Delta = { increment?: number; decrement?: number };

/** Transacción falsa: el update condicional es atómico como en MySQL. */
function fakeTx(balance: number, active = true) {
  const acc = { balanceArs: balance, active };
  const moves: { reference: string; amountArs: number; balanceAfter: number }[] = [];
  const tx = {
    resellerMovement: {
      findUnique: ({ where }: { where: { reference: string } }) =>
        Promise.resolve(moves.find((m) => m.reference === where.reference) ?? null),
      create: ({ data }: { data: (typeof moves)[number] }) => Promise.resolve(moves.push(data)),
    },
    reseller: {
      updateMany: ({ where, data }: { where: Upd; data: { balanceArs: Delta } }) => {
        if (where.balanceArs && acc.balanceArs < where.balanceArs.gte) return { count: 0 };
        if (where.active && !acc.active) return { count: 0 };
        acc.balanceArs += data.balanceArs.increment ?? -(data.balanceArs.decrement ?? 0);
        return Promise.resolve({ count: 1 });
      },
      findUniqueOrThrow: () => Promise.resolve({ balanceArs: acc.balanceArs }),
    },
  };
  return { acc, moves, tx: tx as unknown as Prisma.TransactionClient };
}
const buy = (ref: string, amountArs: number) =>
  ({ resellerId: 1, amountArs, direction: 'out', type: 'PURCHASE', reference: ref }) as const;

describe('billetera del revendedor', () => {
  it('suma, resta y nunca queda negativo', () => {
    expect(nextBalance(1000, 300, 'in')).toBe(1300);
    expect(nextBalance(1000, 1000, 'out')).toBe(0);
    expect(nextBalance(1000, 1001, 'out')).toBeNull();
    expect(() => nextBalance(1000, -5, 'in')).toThrow();
  });

  it('dos compras juntas con saldo para una sola: pasa una y la otra da 402', async () => {
    const { acc, tx, moves } = fakeTx(1000);
    const results = await Promise.allSettled([
      applyMovement(tx, buy('order:1', 800)),
      applyMovement(tx, buy('order:2', 800)),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(acc.balanceArs).toBe(200);
    expect(moves).toEqual([{ ...moves[0], amountArs: -800, balanceAfter: 200 }]);
  });

  it('una referencia repetida no se anota dos veces', async () => {
    const { acc, tx } = fakeTx(0);
    const refund = { ...buy('refund:unit:7', 500), direction: 'in', type: 'REFUND' } as const;
    expect((await applyMovement(tx, refund)).applied).toBe(true);
    expect((await applyMovement(tx, refund)).applied).toBe(false);
    expect(acc.balanceArs).toBe(500);
  });

  it('con la cuenta pausada el saldo queda congelado para comprar', async () => {
    const { tx } = fakeTx(5000, false);
    await expect(
      applyMovement(tx, { ...buy('order:9', 100), requireActive: true }),
    ).rejects.toThrow(/saldo/);
  });

  it('el control diario encuentra saldos que no cuadran', () => {
    const rows = [1, 2, 3].map((id) => ({ id, balanceArs: id === 2 ? 1000 : id === 1 ? 500 : 0 }));
    const bad = walletMismatches(
      rows,
      new Map([
        [1, 500],
        [2, 900],
      ]),
    );
    expect(bad).toEqual([{ id: 2, balanceArs: 1000, movementsArs: 900 }]);
  });

  it('muestra la referencia en USDT', () => {
    expect(usdtReference(14_200, 1420)).toBe(10);
    expect(usdtReference(14_200, null)).toBeNull();
  });
});
