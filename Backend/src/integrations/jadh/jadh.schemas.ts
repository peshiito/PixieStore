import { z } from 'zod';

// Respuestas de JADH (docs/jadhstore.md). Del usuario solo nos interesa el saldo: el nombre del
// titular no se guarda ni se loguea.
export const jadhBalanceSchema = z.object({
  ok: z.literal(true),
  user: z.object({ balance: z.number() }),
});

export const jadhPackageSchema = z.object({
  package_id: z.number(),
  name: z.string(),
  price: z.number(),
  available: z.boolean(),
  stock: z.number().optional(),
});

export const jadhProductSchema = z.object({
  product_id: z.number(),
  name: z.string(),
  slug: z.string().optional(),
  category: z.string().optional(),
  mode: z.enum(['id', 'pin', 'solicitud']),
  fields: z.array(z.object({ name: z.string() }).loose()).default([]),
  packages: z.array(jadhPackageSchema),
});

export const jadhProductsSchema = z.object({
  ok: z.literal(true),
  user: z.object({ balance: z.number() }).loose().optional(),
  products: z.array(jadhProductSchema),
});

export const JADH_ORDER_STATUS = [
  'en_cola',
  'procesando',
  'en_revision',
  'completada',
  'fallida',
] as const;

/** Orden de JADH. El formato exacto falta en la documentación: se aceptan campos de más. */
export const jadhOrderSchema = z
  .object({
    order_id: z.union([z.string(), z.number()]).transform(String),
    external_order_id: z.string().optional(),
    status: z.enum(JADH_ORDER_STATUS),
    error_code: z.string().nullish(),
    refunded: z.boolean().optional(),
  })
  .loose();

export const jadhErrorBodySchema = z
  .object({
    ok: z.boolean().optional(),
    error: z.string().optional(),
    error_code: z.string().optional(),
    code: z.string().optional(),
  })
  .loose();

export type JadhProduct = z.infer<typeof jadhProductSchema>;
export type JadhOrder = z.infer<typeof jadhOrderSchema>;
export type JadhOrderStatus = (typeof JADH_ORDER_STATUS)[number];
