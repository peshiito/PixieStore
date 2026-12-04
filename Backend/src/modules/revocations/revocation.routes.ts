import { Router } from 'express';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import { requestRevocation, revocationSchema } from './revocation.service.js';

export const revocationsRouter = Router();

revocationsRouter.post('/', createRateLimiter(3), async (req, res) => {
  sendOk(res, await requestRevocation(revocationSchema.parse(req.body), req.ip), 201);
});
