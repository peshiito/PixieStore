import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { currentAdmin, requirePermission } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { audit } from './admin-audit.js';

export const revocationsAdminRouter = Router();
revocationsAdminRouter.use(requirePermission('revocations.manage'));

revocationsAdminRouter.get('/', async (req, res) => {
  const { handled } = z
    .object({ handled: z.enum(['true', 'false']).default('false') })
    .parse(req.query);
  sendOk(
    res,
    await prisma.revocationRequest.findMany({
      where: { handled: handled === 'true' },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  );
});

/** Ya se habló con el comprador y se resolvió (cancelación, devolución o se explicó que no corresponde). */
revocationsAdminRouter.post('/:id/handled', async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params['id']);
  const { count } = await prisma.revocationRequest.updateMany({
    where: { id, handled: false },
    data: { handled: true },
  });
  if (count) await audit(currentAdmin(res).id, 'revocation.handled', String(id));
  sendOk(res, { ok: count === 1 });
});
