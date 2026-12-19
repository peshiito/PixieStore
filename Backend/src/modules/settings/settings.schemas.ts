import { z } from 'zod';

/** Cargas: automáticas con JADH o a mano (los pedidos pagos esperan a que el equipo los cargue). */
export const fulfillmentSchema = z.object({ mode: z.enum(['AUTO', 'MANUAL']).default('AUTO') });

/** Por qué la tienda entró sola en mantenimiento. */
export const MAINTENANCE_REASONS = ['jadh_down', 'chytapay_down'] as const;

export const maintenanceSchema = z.object({
  enabled: z.boolean().default(false),
  /** Mensaje opcional para la tienda, ej. "Volvemos a las 20 h". */
  message: z.string().trim().max(160).nullable().default(null),
  since: z.string().nullable().default(null),
  /** true = lo prendió el sistema (y lo apaga solo); false = lo prendió alguien a mano. */
  auto: z.boolean().default(false),
  reason: z.enum(MAINTENANCE_REASONS).nullable().default(null),
});

/** Dólar para pasar a pesos los costos de JADH: automático (Binance P2P) o el que cargue Ezequiel. */
export const usdRateSchema = z.object({
  mode: z.enum(['auto', 'manual']).default('auto'),
  manual: z.number().positive().max(1_000_000).nullable().default(null),
  auto: z
    .object({ value: z.number().positive(), source: z.string(), at: z.string() })
    .nullable()
    .default(null),
});

/** Comisión de Chytapay por cobro: un % y/o un monto fijo. */
export const feesSchema = z.object({
  chytapayPercent: z.number().min(0).max(30).default(0),
  chytapayFixedArs: z.number().int().min(0).max(100_000).default(0),
});

/** Cuánto esperar con una API caída antes de pasar a mantenimiento (pedido: "unos minutos"). */
export const watchSchema = z.object({
  downMinutes: z.number().int().min(1).max(10).default(3),
});

/** Aviso de stock bajo: cuando el saldo cubre menos de N recargas del paquete más vendido (0 = no). */
export const stockSchema = z.object({
  lowStockRecharges: z.number().int().min(0).max(500).default(10),
});

/**
 * Pixie Revendedores: carga mínima de saldo y a dónde mandar los USDT (Binance ID, email o teléfono de Binance de
 * Ezequiel; vacío = el portal solo ofrece WhatsApp).
 */
export const resellersSchema = z.object({
  minTopupArs: z.number().int().min(0).max(10_000_000).default(10_000),
  binancePay: z.string().trim().max(60).default(''),
});

export const SETTINGS = {
  fulfillment: fulfillmentSchema,
  maintenance: maintenanceSchema,
  usd_rate: usdRateSchema,
  fees: feesSchema,
  watch: watchSchema,
  stock: stockSchema,
  resellers: resellersSchema,
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]>;
