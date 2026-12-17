import { logger } from '../../../lib/logger.js';
import { prisma } from '../../../lib/prisma.js';
import { norm } from './topup-rules.js';

/**
 * Deja cada `binanceKey` con la MISMA normalización que compara los pagos (`norm`). La migración
 * solo pudo hacer LOWER(TRIM()) en SQL; esto corrige lo que difiera. Si dos cuentas quedan con el
 * mismo nombre, la segunda pierde la clave (no puede informar cargas hasta poner otro) y se avisa.
 */
export async function syncBinanceKeys(): Promise<void> {
  const rows = await prisma.reseller.findMany({
    where: { binanceName: { not: null } },
    select: { id: true, binanceName: true, binanceKey: true },
    orderBy: { id: 'asc' },
  });
  const seen = new Set<string>();
  for (const r of rows) {
    const key = norm(r.binanceName ?? '');
    const next = seen.has(key) ? null : key;
    seen.add(key);
    if (next === r.binanceKey) continue;
    if (next === null)
      logger.warn({ resellerId: r.id }, 'Nombre de Binance repetido: queda sin clave');
    await prisma.reseller
      .update({
        where: { id: r.id },
        data: { binanceKey: next, ...(next === null && { binanceName: null }) },
      })
      .catch((err: unknown) =>
        logger.warn({ err, resellerId: r.id }, 'No se pudo ajustar binanceKey'),
      );
  }
}
