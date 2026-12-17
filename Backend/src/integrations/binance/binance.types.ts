/** Una operación de Binance Pay de la cuenta de Ezequiel (solo lo que usamos). */
export interface PayTransaction {
  /** ID de transacción de Binance (P_…). */
  transactionId: string;
  /** "ID de orden": el número que muestra la app de Binance (el que suele pegar el revendedor). */
  orderId: string | null;
  /** ms desde 1970. */
  time: number;
  /** Positivo = entró a la cuenta de Ezequiel; negativo = salió. */
  amount: string;
  currency: string;
  /** C2C (transferencia entre personas), PAY, CRYPTO_BOX, … */
  orderType: string;
  /** Nombre (apodo) de quien pagó, si Binance lo informa. */
  payerName: string | null;
}

export interface BinanceClient {
  mode: 'mock' | 'live';
  /** Historial de Binance Pay entre esas fechas (ms). Máximo 90 días, hasta 100 operaciones. */
  payTransactions(startTime: number, endTime: number): Promise<PayTransaction[]>;
}

/** Binance no respondió, rechazó la clave o pidió esperar: se reintenta en la próxima vuelta. */
export class BinanceError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`Binance respondió ${status} (${code})`);
  }
}
