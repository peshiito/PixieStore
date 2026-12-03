import type { JadhOrder, JadhProduct } from './jadh.schemas.js';

export type JadhMode = 'mock' | 'live';

export interface RechargeInput {
  productId: number;
  packageId: number;
  playerId: string;
  /** Nuestra referencia única: reintentar con la misma no cobra dos veces. */
  externalOrderId: string;
}

export interface RechargeResult {
  /** 200 = ya terminó; 202 = sigue en curso (consultar, NUNCA reenviar). */
  httpStatus: number;
  order: JadhOrder;
}

export interface PlayerCheck {
  valid: boolean;
  name: string | null;
}

export interface JadhClient {
  mode: JadhMode;
  getBalance(): Promise<number>;
  getProducts(): Promise<JadhProduct[]>;
  /** Etapa C. */
  verifyName(productId: number, playerId: string): Promise<PlayerCheck>;
  /** Etapa D. Gasta saldo. */
  recharge(input: RechargeInput): Promise<RechargeResult>;
  /** Etapa D. */
  getOrder(orderId: string): Promise<JadhOrder>;
}
