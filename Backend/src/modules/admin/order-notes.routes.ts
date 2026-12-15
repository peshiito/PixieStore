import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { audit } from './admin-audit.js';

/**
 * Notas internas del equipo sobre un pedido. Solo el panel las ve (nunca la vista pública ni el
 * portal de revendedores). No se editan ni se borran: cada una queda con su autor y hora.
 */
export const orderNotesRouter = Router();

export const noteSchema = z.object({ text: z.string().trim().min(1, 'Escribí la nota').max(500) });

export const noteSelect = {
  id: true,
  text: true,
  createdAt: true,
  admin: { select: { id: true, name: true } },
} as const;

orderNotesRouter.post('/:code/notes', requirePermission('orders.view'), async (req, res) => {
  const code = orderCodeSchema.parse(req.params['code']);
  const { text } = noteSchema.parse(req.body);
  const order = await prisma.order.findUnique({ where: { code }, select: { id: true } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'No existe ese pedido');
  const admin = currentAdmin(res);
  const note = await prisma.orderNote.create({
    data: { orderId: order.id, adminId: admin.id, text },
    select: noteSelect,
  });
  await audit(admin.id, 'order.note', code);
  sendOk(res, note, 201);
});
