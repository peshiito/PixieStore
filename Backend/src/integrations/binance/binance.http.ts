import { createHmac } from 'node:crypto';
import { BinanceError, type BinanceClient, type PayTransaction } from './binance.types.js';

const BASE = 'https://api.binance.com';

interface Options {
  apiKey: string;
  apiSecret: string;
  timeoutMs: number;
}

/** Firma HMAC-SHA256 de la consulta (lo que pide Binance para los endpoints con clave). */
export const sign = (query: string, secret: string) =>
  createHmac('sha256', secret).update(query).digest('hex');

interface RawPay {
  transactionId?: unknown;
  orderId?: unknown;
  transactionTime?: unknown;
  amount?: unknown;
  currency?: unknown;
  orderType?: unknown;
  payerInfo?: { name?: unknown };
}

const toPay = (r: RawPay): PayTransaction => ({
  transactionId: String(r.transactionId ?? ''),
  orderId: r.orderId === undefined || r.orderId === null ? null : String(r.orderId).slice(0, 80),
  time: Number(r.transactionTime ?? 0),
  amount: String(r.amount ?? '0'),
  currency: String(r.currency ?? ''),
  orderType: String(r.orderType ?? ''),
  payerName: typeof r.payerInfo?.name === 'string' ? r.payerInfo.name.slice(0, 100) : null,
});

/** Cliente real (solo lectura). Nunca devuelve ni registra la clave. */
export function createHttpBinanceClient(o: Options): BinanceClient {
  return {
    mode: 'live',
    async payTransactions(startTime, endTime) {
      const query = new URLSearchParams({
        ...{ startTime: String(startTime), endTime: String(endTime), limit: '100' },
        ...{ recvWindow: '10000', timestamp: String(Date.now()) },
      }).toString();
      const url = `${BASE}/sapi/v1/pay/transactions?${query}&signature=${sign(query, o.apiSecret)}`;
      let res: Response;
      try {
        res = await fetch(url, {
          headers: { 'X-MBX-APIKEY': o.apiKey },
          signal: AbortSignal.timeout(o.timeoutMs),
        });
      } catch {
        throw new BinanceError(0, 'NETWORK');
      }
      const body = (await res.json().catch(() => ({}))) as { code?: unknown; data?: RawPay[] };
      if (!res.ok || !Array.isArray(body.data)) {
        throw new BinanceError(res.status, String(body.code ?? 'HTTP_ERROR').slice(0, 30));
      }
      return body.data.map(toPay);
    },
  };
}
