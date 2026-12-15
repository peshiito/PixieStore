import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { audit } from './admin-audit.js';

export const packagesAdminRouter = Router();
packagesAdminRouter.use(requirePermission('packages.edit'));

// El costo en JADH NO va acá: lo ve solo quien tiene finance.view (en /api/admin/finance/packages).
const noCost = { omit: { jadhCostUsd: true } } as const;

packagesAdminRouter.get('/', async (_req, res) => {
  sendOk(res, await prisma.package.findMany({ orderBy: { sortOrder: 'asc' }, ...noCost }));
});

const patchSchema = z.object({
  priceArs: z.number().int().min(100).max(10_000_000).optional(),
  active: z.boolean().optional(),
  popular: z.boolean().optional(),
  /** Precio de Pixie Revendedores (null = no se vende a revendedores). */
  resellerPriceArs: z.number().int().min(100).max(10_000_000).nullable().optional(),
});

/** Precio de venta, pausar/reactivar y "Más pedido". El costo en JADH no se toca desde acá. */
packagesAdminRouter.patch('/:id', async (req, res) => {
  const id = z.string().max(20).parse(req.params['id']);
  const data = patchSchema.parse(req.body);
  const exists = await prisma.package.count({ where: { id } });
  if (!exists) throw new AppError(404, 'NOT_FOUND', 'No existe ese paquete');
  if (data.popular)
    await prisma.package.updateMany({ where: { popular: true }, data: { popular: false } });
  const pkg = await prisma.package.update({ where: { id }, data, ...noCost });
  await audit(currentAdmin(res).id, 'package.update', id, data);
  sendOk(res, pkg);
});

/** Ids sin repetir (el resto lo valida la ruta contra los paquetes que existen). */
export const orderSchema = z.object({
  ids: z
    .array(z.string().min(1).max(20))
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'Hay un paquete repetido'),
});

/** Orden en que se ven los paquetes en la tienda y en el portal: llegan TODOS los ids, en orden. */
packagesAdminRouter.put('/order', async (req, res) => {
  const { ids } = orderSchema.parse(req.body);
  const all = await prisma.package.findMany({ select: { id: true } });
  if (all.length !== ids.length || !all.every((p) => ids.includes(p.id)))
    throw new AppError(409, 'CONFLICT', 'La lista de paquetes cambió: recargá la página');
  await prisma.$transaction(
    ids.map((id, i) => prisma.package.update({ where: { id }, data: { sortOrder: i } })),
  );
  await audit(currentAdmin(res).id, 'package.order', undefined, { ids });
  sendOk(res, { ok: true });
});
