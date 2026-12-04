import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { currentAdmin, requireOwner } from '../../middlewares/admin-auth.js';
import { AppError } from '../../shared/errors/app-error.js';
import { sendOk } from '../../shared/http/response.js';
import { ALL_PERMISSIONS, PERMISSIONS, effectivePermissions } from '../admins/permissions.js';
import { passwordSchema } from '../auth/auth.schemas.js';
import { hashPassword } from '../auth/password.js';
import { revokeAllSessions } from '../auth/session.service.js';
import { audit } from './admin-audit.js';

/** Solo el dueño: crear ayudantes, darles permisos y desactivarlos. */
export const teamAdminRouter = Router();
teamAdminRouter.use(requireOwner);

const perms = z.array(z.enum(ALL_PERMISSIONS as [string, ...string[]])).max(ALL_PERMISSIONS.length);

teamAdminRouter.get('/', async (_req, res) => {
  const rows = await prisma.admin.findMany({ orderBy: { createdAt: 'asc' } });
  sendOk(res, {
    catalog: PERMISSIONS,
    members: rows.map((a) => ({
      ...{ id: a.id, name: a.name, email: a.email, role: a.role, active: a.active },
      permissions: effectivePermissions(a),
    })),
  });
});

teamAdminRouter.post('/', async (req, res) => {
  const input = z
    .object({
      name: z.string().trim().min(1).max(60),
      email: z.email().max(191),
      password: passwordSchema,
      permissions: perms,
    })
    .parse(req.body);
  const email = input.email.toLowerCase();
  if (await prisma.admin.count({ where: { email } }))
    throw new AppError(409, 'CONFLICT', 'Ya existe ese email');
  const a = await prisma.admin.create({
    data: {
      name: input.name,
      email,
      role: 'STAFF',
      permissions: input.permissions,
      passwordHash: await hashPassword(input.password),
    },
  });
  await audit(currentAdmin(res).id, 'team.create', email);
  sendOk(res, { id: a.id }, 201);
});

teamAdminRouter.patch('/:id', async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params['id']);
  const data = z
    .object({ permissions: perms.optional(), active: z.boolean().optional() })
    .parse(req.body);
  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target || target.role === 'OWNER')
    throw new AppError(404, 'NOT_FOUND', 'No existe ese ayudante');
  await prisma.admin.update({ where: { id }, data });
  if (data.active === false) await revokeAllSessions(id); // afuera ya
  await audit(currentAdmin(res).id, 'team.update', target.email, data);
  sendOk(res, { ok: true });
});
