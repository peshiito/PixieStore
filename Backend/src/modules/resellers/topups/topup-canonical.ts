import { binanceClient } from '../../../integrations/binance/binance.factory.js';
import { BinanceError, type BinanceClient } from '../../../integrations/binance/binance.types.js';
import { fetchAllPay } from './topup-fetch.js';
import { txKeys } from './topup-ticket.js';
import { sameOperation } from './topup-reference.js';

const LOOKBACK_MS = 7 * 24 * 3600_000;

/**
 * Para acreditar a mano: busca en Binance la operación con ese número (ID de orden o de transacción)
 * y devuelve su ticket CANÓNICO (el ID de transacción), igual que el buscador automático. Así los
 * dos caminos chocan contra el mismo ticket único y nunca se cobra dos veces. Si Binance no está o no
 * la encuentra, queda el número que pegó el revendedor.
 */
export async function canonicalTicket(
  reference: string,
  client: BinanceClient | null = binanceClient,
) {
  const none = { key: reference, txId: null as string | null, orderId: null as string | null };
  if (!client) return none;
  try {
    const rows = await fetchAllPay(client, Date.now() - LOOKBACK_MS, Date.now());
    const t = rows.find((r) => sameOperation(reference, txKeys(r)));
    if (!t) return none;
    const [txId, orderId = null] = txKeys(t);
    return { key: txId ?? reference, txId: txId ?? null, orderId };
  } catch (err) {
    if (err instanceof BinanceError) return none;
    throw err;
  }
}
