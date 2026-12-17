import type { BinanceClient, PayTransaction } from '../../../integrations/binance/binance.types.js';

const MAX_DEPTH = 6;

/**
 * Todas las operaciones entre esas fechas. Binance devuelve hasta 100 por consulta: si llegan 100,
 * se parte el rango en dos y se pide cada mitad (como mucho 6 veces), así no se pierde ninguna.
 */
export async function fetchAllPay(
  client: BinanceClient,
  start: number,
  end: number,
  depth = 0,
): Promise<PayTransaction[]> {
  const rows = await client.payTransactions(start, end);
  if (rows.length < 100 || depth >= MAX_DEPTH || end - start < 60_000) return rows;
  const mid = Math.floor((start + end) / 2);
  const [a, b] = await Promise.all([
    fetchAllPay(client, start, mid, depth + 1),
    fetchAllPay(client, mid + 1, end, depth + 1),
  ]);
  return [...a, ...b];
}
