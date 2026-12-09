import { z } from 'zod';
import { playerIdSchema } from '../../orders/orders.schemas.js';

/** Igual que la tienda: hasta 10 del mismo paquete por compra, un solo ID. */
export const RESELLER_MAX_QTY = 10;

export const buySchema = z.object({
  packageId: z.string().min(1).max(20),
  qty: z.number().int().min(1).max(RESELLER_MAX_QTY),
  playerId: playerIdSchema,
  /** "Revisé el ID": obligatorio cuando JADH no puede verificarlo (lo normal con Free Fire). */
  idChecked: z.boolean().default(false),
});
export type BuyInput = z.infer<typeof buySchema>;
