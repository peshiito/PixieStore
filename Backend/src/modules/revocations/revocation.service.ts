import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';

export const revocationSchema = z.object({
  orderCode: z.string().trim().toUpperCase().min(5).max(20),
  name: z.string().trim().min(1).max(60),
  contact: z.string().trim().min(5).max(100),
  reason: z.string().trim().max(500).optional(),
});
export type RevocationInput = z.infer<typeof revocationSchema>;

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const code6 = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

/**
 * Botón de arrepentimiento: se registra SIEMPRE y el comprador recibe su código al instante. La
 * respuesta no dice si el pedido existe ni cómo está (el código de pedido es una credencial). Qué
 * corresponde según el estado lo decide el equipo desde el panel.
 */
export async function requestRevocation(
  input: RevocationInput,
  ip?: string,
): Promise<{ code: string }> {
  const order = await prisma.order.findUnique({
    where: { code: input.orderCode },
    select: { id: true, status: true },
  });
  const row = await prisma.revocationRequest.create({
    data: {
      code: `ARR-${code6()}`,
      orderCode: input.orderCode,
      orderId: order?.id ?? null,
      orderStatus: order?.status ?? null,
      name: input.name,
      contact: input.contact,
      reason: input.reason || null,
      ip: ip?.slice(0, 45) ?? null,
    },
  });
  logger.warn({ id: row.id }, 'Pedido de arrepentimiento para atender en el panel');
  return { code: row.code };
}
