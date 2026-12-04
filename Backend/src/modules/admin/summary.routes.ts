import type { Request, Response } from 'express';
import { currentAdmin } from '../../middlewares/admin-auth.js';
import { sendOk } from '../../shared/http/response.js';
import { adminSummary } from './summary.service.js';

export async function summaryRouterHandler(_req: Request, res: Response): Promise<void> {
  sendOk(res, await adminSummary(currentAdmin(res).permissions));
}
