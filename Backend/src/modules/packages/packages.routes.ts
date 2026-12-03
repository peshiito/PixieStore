import { Router } from 'express';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import { listPackages } from './packages.service.js';

export const packagesRouter = Router();

packagesRouter.get('/', createRateLimiter(60), async (_req, res) => {
  sendOk(res, await listPackages());
});
