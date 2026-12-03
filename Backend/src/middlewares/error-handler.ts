import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/errors/app-error.js';
import { sendError } from '../shared/http/response.js';
import { logger } from '../lib/logger.js';

/** Errores que genera body-parser (JSON mal formado, body demasiado grande). */
function isBodyParserError(err: unknown): err is { type: string } {
  return typeof err === 'object' && err !== null && 'type' in err;
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    return sendError(res, err.status, err.code, err.message, err.details);
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return sendError(res, 422, 'VALIDATION_ERROR', 'Datos inválidos', details);
  }
  if (isBodyParserError(err) && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'El cuerpo no es un JSON válido');
  }
  if (isBodyParserError(err) && err.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'El cuerpo es demasiado grande');
  }
  // Error inesperado: se loguea completo, pero al cliente no se le filtra nada interno.
  logger.error({ err, method: req.method, path: req.path }, 'Error no controlado');
  sendError(res, 500, 'INTERNAL_ERROR', 'Error interno del servidor');
}
