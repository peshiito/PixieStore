import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { reviewImageUrl } from '../media/review-image.js';
import { audit } from './admin-audit.js';

export const reviewsAdminRouter = Router();
reviewsAdminRouter.use(requirePermission('reviews.manage'));

const status = z.enum(['HELD', 'PUBLISHED', 'HIDDEN']);

reviewsAdminRouter.get('/', async (req, res) => {
  const { status: s } = z.object({ status: status.default('HELD') }).parse(req.query);
  const rows = await prisma.review.findMany({
    where: { status: s },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { order: { select: { code: true, name: true, phone: true } } },
  });
  sendOk(
    res,
    rows.map((r) => ({ ...r, image: reviewImageUrl(r.imageFile) })),
  );
});

/** Publicar (aprobar una frenada o volver a mostrar una oculta) u ocultar con un motivo. */
reviewsAdminRouter.post('/:id', async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params['id']);
  const { action, reason } = z
    .object({ action: z.enum(['publish', 'hide']), reason: z.string().trim().max(200).optional() })
    .parse(req.body);
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new AppError(404, 'NOT_FOUND', 'No existe esa reseña');
  await prisma.review.update({
    where: { id },
    data:
      action === 'publish'
        ? { status: 'PUBLISHED', hiddenReason: null }
        : { status: 'HIDDEN', hiddenReason: reason ?? null },
  });
  await audit(currentAdmin(res).id, `review.${action}`, String(id));
  sendOk(res, { ok: true });
});
