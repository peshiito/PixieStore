import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { sendError } from '../shared/http/response.js';

/** Limita por IP. En producción detrás de un proxy hay que configurar `trust proxy`. */
export function createRateLimiter(limit: number, windowMs = 60_000) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) =>
      sendError(res, 429, 'RATE_LIMITED', 'Demasiadas solicitudes, probá de nuevo en un rato'),
  });
}

/** Login: 5 intentos fallidos cada 15 min por IP + email. Los exitosos no cuentan. */
export function createLoginLimiter() {
  return rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
      return `${ipKeyGenerator(req.ip ?? '')}:${email.slice(0, 191)}`;
    },
    handler: (_req, res) =>
      sendError(res, 429, 'RATE_LIMITED', 'Demasiados intentos. Probá de nuevo en 15 minutos.'),
  });
}
