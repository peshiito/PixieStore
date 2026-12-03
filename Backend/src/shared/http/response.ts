import type { Response } from 'express';
import type { ErrorCode } from '../errors/app-error.js';

/** Respuesta exitosa con el formato { success, data }. */
export function sendOk<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ success: true, data });
}

export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  error: string,
  details?: unknown,
): void {
  res.status(status).json({ success: false, error, code, ...(details ? { details } : {}) });
}
