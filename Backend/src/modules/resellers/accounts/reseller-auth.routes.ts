import { Router } from 'express';
import { createLoginLimiter, createRateLimiter } from '../../../middlewares/rate-limit.js';
import { sendOk } from '../../../shared/http/response.js';
import { changeResellerPasswordSchema, resellerLoginSchema } from '../reseller.schemas.js';
import { changeResellerPassword, resellerLogin } from './reseller-auth.service.js';
import { clearResellerCookie, setResellerCookie } from './reseller-cookie.js';
import { currentReseller, requireReseller } from './reseller.middleware.js';
import { revokeResellerSession } from './reseller-session.js';

/** Entrar, salir, ver la cuenta y cambiar la contraseña (también con la temporal). */
export const resellerAuthRouter = Router();

resellerAuthRouter.post('/auth/login', createLoginLimiter('login'), async (req, res) => {
  const { login, password } = resellerLoginSchema.parse(req.body);
  const meta = {
    ...(req.ip && { ip: req.ip }),
    ...(req.get('user-agent') && { userAgent: req.get('user-agent') }),
  };
  const { reseller, token, expiresAt } = await resellerLogin(login, password, meta);
  setResellerCookie(res, token, expiresAt);
  sendOk(res, { name: reseller.name, mustChangePassword: reseller.mustChangePassword });
});

resellerAuthRouter.post('/auth/logout', requireReseller, async (_req, res) => {
  const r = currentReseller(res);
  await revokeResellerSession(r.id, r.sessionId);
  clearResellerCookie(res);
  sendOk(res, { ok: true });
});

resellerAuthRouter.get('/me', requireReseller, (_req, res) => {
  const { id, username, name, mustChangePassword } = currentReseller(res);
  sendOk(res, { id, username, name, mustChangePassword });
});

resellerAuthRouter.post(
  '/me/password',
  requireReseller,
  createRateLimiter(5, 15 * 60_000),
  async (req, res) => {
    const { current, next } = changeResellerPasswordSchema.parse(req.body);
    const r = currentReseller(res);
    await changeResellerPassword(r.id, r.sessionId, current, next);
    sendOk(res, { ok: true });
  },
);
