import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { moderationReason } from '../src/modules/reviews/review.service.js';
import { toPublicReview } from '../src/modules/reviews/review-view.js';
import { reviewInputSchema } from '../src/modules/reviews/review.schemas.js';
import {
  REVIEW_IMAGES_DIR,
  deleteReviewImage,
  isImage,
  saveReviewImage,
} from '../src/modules/media/review-image.js';

const input = (rating: number, text?: string) =>
  reviewInputSchema.parse({ rating: String(rating), ...(text && { text }) });

describe('moderación de reseñas', () => {
  it('4 y 5 estrellas sin nada raro se publican solas', () => {
    expect(moderationReason(input(5, 'Me llegó al toque'), 'Nick')).toBeNull();
  });

  it('1 a 3 estrellas siempre pasan por el equipo', () => {
    expect(moderationReason(input(3, 'Bien'), null)).toMatch(/1 a 3/);
    expect(moderationReason(input(1), null)).toMatch(/1 a 3/);
  });

  it('el filtro frena links, teléfonos e insultos aunque sean 5 estrellas', () => {
    expect(moderationReason(input(5, 'mirá www.otra-tienda.com'), null)).toMatch(/link/);
    expect(moderationReason(input(5, 'llamame 11 2345 6789'), null)).toMatch(/número/);
  });
});

describe('vista pública de la reseña', () => {
  it('muestra el nick o solo los últimos 4 del ID, nunca el ID completo', () => {
    const base = {
      ...{ id: 1, orderId: 1, rating: 5, text: 'Genial', nick: 'Pepe', playerLast4: '6789' },
      ...{ diamonds: 110, imageFile: null, status: 'PUBLISHED' as const, heldReason: null },
      ...{ hiddenReason: null, createdAt: new Date(), updatedAt: new Date() },
    };
    expect(toPublicReview({ ...base, showNick: true }).name).toBe('Pepe');
    expect(toPublicReview({ ...base, showNick: false }).name).toBe('Jugador …6789');
  });
});

describe('foto de la reseña', () => {
  it('rechaza algo que no es imagen aunque se llame .jpg', async () => {
    expect(isImage(Buffer.from('<script>alert(1)</script>'))).toBe(false);
    await expect(saveReviewImage(Buffer.from('no soy una imagen'))).rejects.toMatchObject({
      code: 'INVALID_FILE',
    });
  });

  it('una imagen real se redibuja como WebP con nombre al azar', async () => {
    const png = await sharp({
      create: { width: 40, height: 30, channels: 3, background: '#16587b' },
    })
      .png()
      .toBuffer();
    const name = await saveReviewImage(png);
    expect(name).toMatch(/^[0-9a-f-]{36}\.webp$/);
    const saved = await readFile(join(process.env['UPLOADS_DIR'] ?? '', REVIEW_IMAGES_DIR, name));
    expect(saved.subarray(8, 12).toString('latin1')).toBe('WEBP');
    await deleteReviewImage(name);
  });
});
