import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/app-error.js';

export const REVIEW_IMAGES_DIR = 'reviews';
export const MAX_REVIEW_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_NAME = /^[0-9a-f-]{36}\.webp$/;
const SIDE = 1200;

const invalid = () =>
  new AppError(422, 'INVALID_FILE', 'La foto tiene que ser una imagen JPG, PNG o WebP');

/** Huella de los primeros bytes: JPG, PNG o WebP de verdad (el nombre o la extensión no importan). */
export function isImage(buf: Buffer): boolean {
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf
    .subarray(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp =
    buf.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buf.subarray(8, 12).toString('latin1') === 'WEBP';
  return jpg || png || webp;
}

export const reviewImageUrl = (file: string | null): string | null =>
  file && IMAGE_NAME.test(file) ? `/api/media/reviews/${file}` : null;

/**
 * Foto de una reseña (como en StarPage): huella válida, decodificación con tope de píxeles (contra
 * "bombas"), redibujada de cero como un WebP nuevo de hasta 1200 px (se pierde todo lo escondido:
 * código, GPS, datos del celular) y guardada con nombre al azar.
 */
export async function saveReviewImage(buf: Buffer): Promise<string> {
  if (!isImage(buf)) throw invalid();
  let webp: Buffer;
  try {
    webp = await sharp(buf, { limitInputPixels: 40_000_000, failOn: 'error' })
      .rotate()
      .resize(SIDE, SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw invalid();
  }
  const dir = join(env.UPLOADS_DIR, REVIEW_IMAGES_DIR);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.webp`;
  await writeFile(join(dir, name), webp, { mode: 0o644 });
  return name;
}

export async function deleteReviewImage(file: string | null): Promise<void> {
  if (!file || !IMAGE_NAME.test(file)) return;
  await unlink(join(env.UPLOADS_DIR, REVIEW_IMAGES_DIR, file)).catch(() => undefined);
}
