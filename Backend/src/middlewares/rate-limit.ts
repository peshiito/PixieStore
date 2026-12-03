import { rateLimit } from 'express-rate-limit';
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
