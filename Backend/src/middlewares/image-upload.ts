import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../shared/errors/app-error.js';

/**
 * Recibe UNA imagen en memoria (campo `field`) y traduce los errores de multer a nuestro formato.
 * Se corta por tamaño ANTES de leerla entera; el contenido se valida después (por sus primeros bytes).
 */
export function imageUpload(field: string, maxBytes: number, label: string, fieldSize = 4096) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 5, fieldSize },
  }).single(field);
  const mb = Math.round(maxBytes / 1024 / 1024);
  return (req: Request, res: Response, next: NextFunction): void => {
    upload(req, res, (err: unknown) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        const tooBig = err.code === 'LIMIT_FILE_SIZE';
        const msg = tooBig ? `${label} supera los ${mb} MB` : 'Archivo inválido';
        return next(new AppError(tooBig ? 413 : 422, 'INVALID_FILE', msg));
      }
      next(err);
    });
  };
}
