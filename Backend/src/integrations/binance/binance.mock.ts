import { randomInt } from 'node:crypto';
import type { BinanceClient, PayTransaction } from './binance.types.js';

/**
 * Binance simulado (BINANCE_MODE=mock): arranca vacío y las operaciones se agregan con
 * `mockBinanceControls.pay(...)` (lo usa POST /api/dev/binance/pay y los tests). No hay plata real.
 */
const rows: PayTransaction[] = [];

const digits = (n: number) => Array.from({ length: n }, () => randomInt(10)).join('');

export const mockBinanceControls = {
  /** Una transferencia que "entra" a la cuenta de Ezequiel. Devuelve sus dos números. */
  pay(input: { usdt: number; payerName: string | null; orderId?: string; currency?: string }) {
    const tx: PayTransaction = {
      transactionId: `P_${digits(16)}`,
      orderId: input.orderId ?? digits(18),
      time: Date.now(),
      amount: input.usdt.toFixed(8),
      currency: input.currency ?? 'USDT',
      orderType: 'C2C',
      payerName: input.payerName,
    };
    rows.push(tx);
    return tx;
  },
  reset() {
    rows.length = 0;
  },
};

export function createMockBinanceClient(): BinanceClient {
  return {
    mode: 'mock',
    async payTransactions(startTime, endTime) {
      return rows.filter((t) => t.time >= startTime && t.time <= endTime);
    },
  };
}
