import { z } from 'zod';
import { ORDER_CODE } from './order-code.js';

export const playerIdSchema = z
  .string()
  .trim()
  .regex(/^\d{5,20}$/, 'Solo números (5 a 20)');

export const createOrderSchema = z.object({
  name: z.string().trim().min(1).max(60),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().min(8).max(15)),
  playerId: playerIdSchema,
  items: z
    .array(z.object({ id: z.string().max(20), qty: z.number().int().min(1).max(10) }))
    .min(1)
    .max(10),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderCodeSchema = z
  .string()
  .transform((v) => v.toUpperCase())
  .pipe(z.string().regex(ORDER_CODE, 'Código de pedido inválido'));
