import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../../lib/prisma.js';
import { requireOwner } from '../../../middlewares/admin-auth.js';
import { sendOk } from '../../../shared/http/response.js';
import { describeAction } from './audit-labels.js';

/** /api/admin/team/activity: quién hizo qué en el panel (solo el dueño). De a 30, del más nuevo. */
export const activityAdminRouter = Router();
activityAdminRouter.use(requireOwner);

const PAGE = 30;
const query = z.object({
  before: z.coerce.number().int().positive().optional(),
  adminId: z.coerce.number().int().positive().optional(),
});

activityAdminRouter.get('/', async (req, res) => {
  const q = query.parse(req.query);
  const rows = await prisma.adminAction.findMany({
    where: { ...(q.adminId && { adminId: q.adminId }), ...(q.before && { id: { lt: q.before } }) },
    orderBy: { id: 'desc' },
    take: PAGE + 1,
    include: { admin: { select: { id: true, name: true } } },
  });
  const page = rows.slice(0, PAGE);
  const ids = page
    .map((r) => r.target?.match(/^reseller:(\d+)$/)?.[1])
    .filter((v): v is string => !!v)
    .map(Number);
  const resellers = ids.length
    ? await prisma.reseller.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true },
      })
    : [];
  const names = new Map(resellers.map((r) => [r.id, r.name]));
  sendOk(res, {
    items: page.map((r) => ({
      id: r.id,
      at: r.createdAt,
      admin: r.admin,
      action: r.action,
      ...describeAction(r, names),
    })),
    next: rows.length > PAGE ? page.at(-1)?.id : null,
  });
});
