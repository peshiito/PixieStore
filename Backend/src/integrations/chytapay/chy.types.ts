export type ChyMode = 'mock' | 'sandbox' | 'live';

/** Cobro tipo checkout (el comprador lo paga desde su banco o billetera con su DNI/CUIL). */
export interface ChyCheckoutInput {
  /** El código del pedido (AB790-803). */
  referenceId: string;
  amount: number;
  description: string;
  /** 3 a 60 minutos. */
  expiresInMinutes: number;
}

export interface ChyPaymentRequest {
  paymentRequestId: string;
  referenceId: string;
  amount: number;
  state: string;
}

export interface ChyClient {
  mode: ChyMode;
  createCheckout(input: ChyCheckoutInput): Promise<ChyPaymentRequest>;
  /** Chequeo de que Chytapay responde (en real: pedir el token de OAuth). No cobra nada. */
  ping(): Promise<void>;
}

/** Error de Chytapay. Decidir por `kind`, nunca por el texto. */
export type ChyErrorKind = 'duplicate' | 'auth' | 'unavailable' | 'rejected';

export class ChyError extends Error {
  constructor(
    readonly kind: ChyErrorKind,
    readonly status: number,
    readonly code: string,
  ) {
    super(`Chytapay: ${code}`);
    this.name = 'ChyError';
  }
}
