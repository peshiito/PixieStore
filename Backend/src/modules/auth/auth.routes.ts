import { Router } from 'express';
import { currentAdmin, requireCsrfHeader, requireSession } from '../../middlewares/admin-auth.js';
import { createLoginLimiter, createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import { changePasswordSchema, loginSchema } from './auth.schemas.js';
import { changePassword, login } from './auth.service.js';
import { clearSessionCookie, setSessionCookie } from './session-cookie.js';
import { revokeSession } from './session.service.js';

export const authRouter = Router();
authRouter.use(requireCsrfHeader);

authRouter.post('/login', createLoginLimiter(), async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const meta = {
    ...(req.ip && { ip: req.ip }),
    ...(req.get('user-agent') && { userAgent: req.get('user-agent') }),
  };
  const { admin, token, expiresAt } = await login(email, password, meta);
  setSessionCookie(res, token, expiresAt);
  sendOk(res, { name: admin.name });
});

authRouter.use(requireSession);

authRouter.get('/me', (_req, res) => {
  const { id, name, email, role, permissions } = currentAdmin(res);
  sendOk(res, { id, name, email, role, permissions });
});

authRouter.post('/logout', async (_req, res) => {
  const admin = currentAdmin(res);
  await revokeSession(admin.id, admin.sessionId);
  clearSessionCookie(res);
  sendOk(res, { ok: true });
});

authRouter.post('/password', createRateLimiter(5, 15 * 60_000), async (req, res) => {
  const { current, next } = changePasswordSchema.parse(req.body);
  const admin = currentAdmin(res);
  await changePassword(admin.id, admin.sessionId, current, next);
  sendOk(res, { ok: true });
});
