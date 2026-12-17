import { env } from '../../config/env.js';
import { createHttpBinanceClient } from './binance.http.js';
import { createMockBinanceClient } from './binance.mock.js';
import type { BinanceClient } from './binance.types.js';

/** null = Binance no está configurado (BINANCE_MODE=off): las cargas quedan para revisar a mano. */
export const binanceClient: BinanceClient | null = (() => {
  if (env.BINANCE_MODE === 'off') return null;
  if (env.BINANCE_MODE === 'mock') return createMockBinanceClient();
  return createHttpBinanceClient({
    apiKey: env.BINANCE_API_KEY ?? '',
    apiSecret: env.BINANCE_API_SECRET ?? '',
    timeoutMs: env.BINANCE_TIMEOUT_MS,
  });
})();
