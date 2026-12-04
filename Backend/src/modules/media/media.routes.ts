import { resolve } from 'node:path';
import express, { Router } from 'express';
import { env } from '../../config/env.js';
import { IMAGE_NAME, REVIEW_IMAGES_DIR } from './review-image.js';

export const mediaRouter = Router();

/** Fotos de reseñas: solo nuestros nombres (uuid.webp), nunca listados de carpeta ni otros archivos. */
mediaRouter.use(
  '/reviews',
  (req, res, next) => (IMAGE_NAME.test(req.path.slice(1)) ? next() : res.status(404).end()),
  express.static(resolve(env.UPLOADS_DIR, REVIEW_IMAGES_DIR), {
    index: false,
    dotfiles: 'deny',
    maxAge: '30d',
    immutable: true,
  }),
);
