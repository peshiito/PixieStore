import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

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
  /** Rango de fechas (de creación), ej. 2026-12-01. `to` incluye todo ese día. */
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  /** Tienda pública o Pixie Revendedores (y un revendedor en particular). */
  channel: z.enum(['STORE', 'RESELLER']).optional(),
  resellerId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
const PAGE = 30;

/** Lista de pedidos para el panel (incluye datos de contacto: solo para el equipo). */
export async function listOrders(input: z.infer<typeof listQuerySchema>) {
  const q = input.q?.toUpperCase();
  const where: Prisma.OrderWhereInput = {
    ...(input.status && { status: input.status }),
    ...(input.channel && { channel: input.channel }),
    ...(input.resellerId && { resellerId: input.resellerId }),
    ...((input.from ?? input.to) && {
      createdAt: {
        ...(input.from && { gte: input.from }),
        ...(input.to && { lt: new Date(input.to.getTime() + 86_400_000) }),
      },
    }),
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
        channel: true,
        reseller: { select: { id: true, name: true, username: true } },
        _count: { select: { notes: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE)) };
}
