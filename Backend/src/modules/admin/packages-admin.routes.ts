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
