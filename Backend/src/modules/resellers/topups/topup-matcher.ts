import { binanceClient } from '../../../integrations/binance/binance.factory.js';
import { BinanceError, type BinanceClient } from '../../../integrations/binance/binance.types.js';
import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { readSetting } from '../../settings/settings.store.js';
import { fetchAllPay } from './topup-fetch.js';
import { sameOperation } from './topup-reference.js';
import { settleTopup } from './topup-settle.js';
import { txKeys } from './topup-ticket.js';

const GIVE_UP_MS = 30 * 60_000;
const RETRY_MS = 24 * 3600_000;
const LOOKBACK_MS = 3 * 24 * 3600_000;

/** Primero las que esperan; con lugar, las "no encontradas" de las últimas 24 h. */
async function searchable() {
  const pending = await prisma.resellerTopup.findMany({
    where: { status: 'PENDING' },
    orderBy: { id: 'asc' },
    take: 50,
  });
  if (pending.length >= 50) return pending;
  const retry = await prisma.resellerTopup.findMany({
    where: { status: 'NOT_FOUND', createdAt: { gte: new Date(Date.now() - RETRY_MS) } },
    orderBy: { id: 'asc' },
    take: 50 - pending.length,
  });
  return [...pending, ...retry];
}

let running = false;

/**
 * Job (30 s, y al informar una carga): busca en el Binance de Ezequiel las cargas que esperan. Solo
 * consulta si hay alguna. Si Binance no responde, no marca nada (se reintenta en la próxima vuelta).
 */
export async function matchPendingTopups(client: BinanceClient | null = binanceClient) {
  if (running) return;
  running = true;
  try {
    const pending = await searchable();
    if (pending.length === 0) return;
    let rows: Awaited<ReturnType<typeof fetchAllPay>> = [];
    if (client) {
      const oldest = Math.min(...pending.map((p) => p.createdAt.getTime()));
      try {
        rows = await fetchAllPay(client, oldest - LOOKBACK_MS, Date.now());
      } catch (err) {
        if (!(err instanceof BinanceError)) throw err;
        logger.warn({ status: err.status, code: err.code }, 'Binance no respondió: se reintenta');
        return;
      }
    }
    const { minTopupArs } = await readSetting('resellers');
    for (const p of pending) {
      const t = rows.find((r) => sameOperation(p.reference, txKeys(r)));
      if (t) await settleTopup(p, t, minTopupArs);
      else if (p.status === 'PENDING' && Date.now() - p.createdAt.getTime() > GIVE_UP_MS) {
        const reason = client ? 'Todavía no la encontramos en Binance' : 'Binance no conectado';
        await prisma.resellerTopup.updateMany({
          where: { id: p.id, status: 'PENDING' },
          data: { status: 'NOT_FOUND', reason },
        });
      }
    }
  } finally {
    running = false;
  }
}

/** Al informar una carga: buscarla ya (sin esperar al próximo ciclo). */
export const kickTopupMatcher = () =>
  void matchPendingTopups().catch((err: unknown) =>
    logger.error({ err }, 'Falló la búsqueda de cargas en Binance'),
  );
