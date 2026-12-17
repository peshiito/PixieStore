import { prisma } from '../../src/lib/prisma.js';
import { applyMovement } from '../../src/modules/resellers/wallet/wallet.service.js';
import { norm } from '../../src/modules/resellers/topups/topup-rules.js';
import type { Rng } from './random.js';

const DAY = 86_400_000;
const RATE = 1420; // el dólar manual de la demo
const txId = (rng: Rng) => `P_${rng.int(10_000_000, 99_999_999)}${rng.int(10_000_000, 99_999_999)}`;

/** Una carga por Binance acreditada sola: la carga + su movimiento `binance:<tx>`, como en la vida real. */
async function credited(rng: Rng, r: { id: number; binanceName: string }, at: Date, usdt: number) {
  const tx = txId(rng);
  const ars = Math.round(usdt * RATE);
  await prisma.$transaction(async (db) => {
    const t = await db.resellerTopup.create({
      data: {
        ...{ resellerId: r.id, reference: tx, rawReference: tx, status: 'CREDITED' },
        ...{ expectedUsdt: usdt, usdRate: RATE, expectedPayer: r.binanceName, amountUsdt: usdt },
        ...{ currency: 'USDT', payerName: r.binanceName, txTime: at, creditedArs: ars },
        ...{ binanceTxId: tx, createdAt: at },
      },
    });
    const m = await applyMovement(db, {
      ...{ resellerId: r.id, amountArs: ars, direction: 'in', type: 'TOPUP' },
      ...{ reference: `binance:${tx}`, reason: 'Carga por Binance' },
    });
    const mv = await db.resellerMovement.update({
      where: { reference: `binance:${tx}` },
      data: { createdAt: at },
    });
    if (m.applied)
      await db.resellerTopup.update({ where: { id: t.id }, data: { movementId: mv.id } });
  });
}

/** Nombre de Binance de cada uno, unas cargas acreditadas y una de Lucho para revisar (pagó otra cuenta). */
export async function createTopups(rng: Rng, usernames: string[]) {
  const people = await prisma.reseller.findMany({ where: { username: { in: usernames } } });
  for (const [i, p] of people.entries()) {
    const r = { id: p.id, binanceName: `${p.name.split(' ')[0]}_BN${rng.int(10, 99)}` };
    await prisma.reseller.update({
      where: { id: p.id },
      data: { binanceName: r.binanceName, binanceKey: norm(r.binanceName) },
    });
    for (let k = 0; k < 3 - i; k++)
      await credited(
        rng,
        r,
        new Date(Date.now() - rng.int(2, 30) * DAY),
        rng.pick([15, 20, 30, 50]),
      );
    if (p.username === 'lucho.gamer') {
      const tx = txId(rng);
      await prisma.resellerTopup.create({
        data: {
          ...{ resellerId: p.id, reference: tx, rawReference: tx, status: 'REVIEW' },
          ...{ expectedUsdt: 20, usdRate: RATE, expectedPayer: r.binanceName, amountUsdt: 20 },
          ...{ currency: 'USDT', payerName: 'Mati Gómez', txTime: new Date(), matchedTxId: tx },
          reason: 'Lo pagó otra cuenta de Binance (Mati Gómez)',
          createdAt: new Date(Date.now() - 40 * 60_000),
        },
      });
    }
  }
}
