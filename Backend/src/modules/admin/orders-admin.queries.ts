import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';

const STATUS = [
  'PAGO',
  'PENDIENTE',
  'ENTREGADO',
  'REVISION',
  'DEMORADO',
  'FALLIDO',
  'VENCIDO',
] as const;

export const listQuerySchema = z.object({
  status: z.enum(STATUS).optional(),
  /** Código de pedido, ID de jugador o teléfono. */
  q: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
const PAGE = 30;

/** Lista de pedidos para el panel (incluye datos de contacto: solo para el equipo). */
export async function listOrders(input: z.infer<typeof listQuerySchema>) {
  const q = input.q?.toUpperCase();
  const where: Prisma.OrderWhereInput = {
    ...(input.status && { status: input.status }),
    ...(q && {
      OR: [{ code: { contains: q } }, { playerId: { contains: q } }, { phone: { contains: q } }],
    }),
  };
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * PAGE,
      take: PAGE,
      select: {
        ...{ code: true, status: true, name: true, playerId: true, playerName: true },
        ...{ diamonds: true, totalArs: true, createdAt: true, refundedAt: true, isDemo: true },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE)) };
}

/** Detalle completo: líneas, pagos, recargas al proveedor, reseña y arrepentimientos. */
export async function orderDetail(code: string) {
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      lines: true,
      payments: { orderBy: { createdAt: 'asc' } },
      units: {
        orderBy: { id: 'asc' },
        select: {
          ...{ id: true, externalOrderId: true, packageId: true, status: true, jadhOrderId: true },
          ...{ attempts: true, checks: true, lastError: true, updatedAt: true },
        },
      },
      review: true,
      revocations: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No existe ese pedido');
  return order;
}
