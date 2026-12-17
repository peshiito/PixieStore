import type { PayTransaction } from '../../../integrations/binance/binance.types.js';

/** Reglas puras de las cargas por Binance (sin base ni red: se testean solas). */

/** Diferencia aceptada entre lo que dijo que mandó y lo que llegó (redondeos de la app). */
const usdtText = (n: number) =>
  n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const TOLERANCE_USDT = 0.01;
/** La transferencia puede ser de hasta 3 días antes de informarla. */
const WINDOW_MS = 3 * 24 * 3600_000;
const SAME_PERSON_TYPES = ['C2C', 'PAY'];

/** USDT para conseguir esos pesos con ese dólar (para arriba, con centavos). */
export const usdtFor = (ars: number, rate: number) => Math.ceil((ars / rate) * 100) / 100;
/** Pesos que se acreditan por esos USDT con el dólar congelado. */
export const arsFor = (usdt: number, rate: number) => Math.round(usdt * rate);

/** Cómo se comparan los nombres de Binance (el del pago y el declarado). */
export const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');

export interface ClaimFacts {
  createdAt: Date;
  expectedUsdt: number;
  expectedPayer: string;
  /** Mínimo en USDT con el dólar congelado de esta carga. */
  minUsdt: number;
}

/**
 * Por qué una operación encontrada NO se acredita sola (queda para que la revise Ezequiel), o null
 * si está todo bien. Los textos los ve el revendedor.
 */
export function topupProblem(c: ClaimFacts, t: PayTransaction): string | null {
  const amount = Number(t.amount);
  if (t.currency !== 'USDT') return `Llegó en ${t.currency.slice(0, 10)}, no en USDT`;
  if (!(amount > 0)) return 'Esa operación es un envío de Ezequiel, no una carga';
  if (!SAME_PERSON_TYPES.includes(t.orderType)) return 'Ese tipo de operación se revisa a mano';
  if (t.time < c.createdAt.getTime() - WINDOW_MS)
    return 'La transferencia es de hace más de 3 días';
  if (!t.payerName) return 'Binance no informó quién pagó';
  if (norm(t.payerName) !== norm(c.expectedPayer)) return 'La pagó otra cuenta de Binance';
  if (Math.abs(amount - c.expectedUsdt) > TOLERANCE_USDT) {
    return `Llegaron ${usdtText(amount)} USDT y dijiste ${usdtText(c.expectedUsdt)}`;
  }
  if (amount + TOLERANCE_USDT < c.minUsdt) return 'Es menos que la carga mínima';
  return null;
}
