import { Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { currentUsdRate } from '../../finance/usd-rate.js';
import { readSetting } from '../../settings/settings.store.js';
import { kickTopupMatcher } from './topup-matcher.js';
import { extractReference } from './topup-reference.js';
import { TOLERANCE_USDT, usdtFor } from './topup-rules.js';
import { alreadyCredited, ticketUsed } from './topup-ticket.js';
import { topupView } from './topup.view.js';

/** Cargas esperando al mismo tiempo por revendedor (que nadie llene la cola probando números). */
const MAX_PENDING = 5;

/** Lo que el portal necesita para armar la carga: dólar, mínimo y a dónde mandar. */
export async function topupInfo(resellerId: number) {
  const [rate, s, me] = await Promise.all([
    currentUsdRate(),
    readSetting('resellers'),
    prisma.reseller.findUniqueOrThrow({ where: { id: resellerId }, select: { binanceName: true } }),
  ]);
  const value = rate?.value ?? null;
  return {
    enabled: Boolean(s.binancePay && value),
    binancePay: s.binancePay || null,
    usdRate: value,
    minTopupArs: s.minTopupArs,
    minUsdt: value ? usdtFor(s.minTopupArs, value) : null,
    binanceName: me.binanceName,
  };
}

/**
 * Informa una carga: los USDT que mandó y el número de la operación. Se congela el dólar de ahora y
 * su nombre de Binance; queda "buscando" hasta que aparezca en el Binance de Ezequiel.
 */
export async function claimTopup(resellerId: number, input: { usdt: number; reference: string }) {
  const info = await topupInfo(resellerId);
  if (!info.enabled || !info.usdRate || info.minUsdt === null) {
    throw new AppError(503, 'TOPUPS_OFF', 'La carga por Binance no está disponible ahora');
  }
  if (!info.binanceName) {
    throw new AppError(422, 'BINANCE_NAME_MISSING', 'Poné el nombre de tu cuenta de Binance');
  }
  if (input.usdt + TOLERANCE_USDT < info.minUsdt) {
    throw new AppError(422, 'BELOW_MIN', `La carga mínima es de ${info.minUsdt} USDT`);
  }
  const pending = await prisma.resellerTopup.count({ where: { resellerId, status: 'PENDING' } });
  if (pending >= MAX_PENDING) {
    throw new AppError(429, 'TOO_MANY_PENDING', 'Esperá a que se acrediten las que ya informaste');
  }
  const reference = extractReference(input.reference);
  if (await ticketUsed(reference)) throw alreadyCredited();
  try {
    const t = await prisma.resellerTopup.create({
      data: {
        ...{ resellerId, reference, rawReference: input.reference.trim().slice(0, 120) },
        expectedUsdt: new Prisma.Decimal(input.usdt).toDecimalPlaces(2),
        usdRate: new Prisma.Decimal(info.usdRate).toDecimalPlaces(2),
        expectedPayer: info.binanceName,
      },
    });
    kickTopupMatcher();
    return topupView(t);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'CONFLICT', 'Ese número de operación ya fue informado');
    }
    throw err;
  }
}
