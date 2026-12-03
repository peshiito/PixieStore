import type { Request, Response } from 'express';
import { sendError } from '../shared/http/response.js';

export function notFound(req: Request, res: Response): void {
  sendError(res, 404, 'ROUTE_NOT_FOUND', `No existe ${req.method} ${req.path}`);
}
