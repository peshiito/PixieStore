import type { UnitStatus } from '../../generated/prisma/client.js';
import type { JadhError } from '../../integrations/jadh/jadh.errors.js';
import type { JadhOrder } from '../../integrations/jadh/jadh.schemas.js';

export interface UnitUpdate {
  status: UnitStatus;
  nextCheckAt: Date | null;
  jadhOrderId?: string;
  lastError?: string | null;
}

const later = (ms: number, now: number) => new Date(now + ms);

/** Cada consulta espera un poco más (mínimo 3 s entre consultas, como pide JADH; máximo 1 min). */
export function nextCheckAfter(checks: number, now = Date.now()): Date {
  return later(Math.min(60_000, 3000 * 2 ** Math.min(checks, 5)), now);
}

/** Estado de JADH → estado de nuestra recarga. */
export function fromJadhOrder(order: JadhOrder, checks: number, now = Date.now()): UnitUpdate {
  const base = { jadhOrderId: order.order_id };
  switch (order.status) {
    case 'completada':
      return { ...base, status: 'COMPLETED', nextCheckAt: null, lastError: null };
    case 'fallida':
      return {
        ...base,
        status: 'FAILED',
        nextCheckAt: null,
        lastError: order.error_code ?? 'FALLIDA',
      };
    case 'en_revision':
      return { ...base, status: 'REVIEW', nextCheckAt: later(60_000, now) };
    default: // en_cola / procesando
      return { ...base, status: 'PROCESSING', nextCheckAt: nextCheckAfter(checks, now) };
  }
}

/**
 * Error al ENVIAR una recarga → qué hacer. Volver a QUEUED es seguro: se reenvía con el mismo
 * external_order_id y JADH devuelve la orden original sin cobrar dos veces.
 */
export function fromSendError(err: JadhError, now = Date.now()): UnitUpdate {
  const retry = (ms: number) => ({
    status: 'QUEUED' as const,
    nextCheckAt: later(ms, now),
    lastError: err.code,
  });
  switch (err.kind) {
    case 'invalid': // JADH no la aceptó (ID o paquete): no se cobró
      return { status: 'FAILED', nextCheckAt: null, lastError: err.code };
    case 'rate_limited':
      return retry((err.retryAfterSec ?? 30) * 1000);
    case 'insufficient_balance':
      return retry(60_000);
    case 'auth':
      return retry(5 * 60_000);
    default: // network, server, unknown_outcome, not_found
      return retry(20_000);
  }
}
