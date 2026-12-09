import { Prisma } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import { deleteReviewImage, saveReviewImage } from '../media/review-image.js';
import { heldReason } from './review-filter.js';
import type { ReviewInput } from './review.schemas.js';
import { toPublicReview } from './review-view.js';

/** 4–5 estrellas se publican solas; 1–3 las mira el equipo primero (para ayudar al cliente). */
export function moderationReason(input: ReviewInput, nick: string | null): string | null {
  if (input.rating <= 3) return 'De 1 a 3 estrellas: la revisa el equipo';
  const nickHeld = input.showNick ? heldReason(nick) : null;
  return heldReason(input.text) ?? (nickHeld && `El nick: ${nickHeld.toLowerCase()}`);
}

/** El comprador opina desde su pedido (el código es su credencial). Una reseña por pedido entregado. */
export async function createReview(code: string, input: ReviewInput, photo?: Buffer) {
  const order = await prisma.order.findUnique({ where: { code } });
  // Los pedidos de revendedores no opinan: tienen muchos códigos y podrían llenar la tienda de 5 ★.
  if (!order || order.channel === 'RESELLER') {
    throw new AppError(404, 'NOT_FOUND', 'No encontramos ese pedido');
  }
  if (order.status !== 'ENTREGADO') {
    throw new AppError(
      409,
      'INVALID_ORDER_STATE',
      'Podés opinar cuando la recarga ya se haya entregado',
    );
  }
  const imageFile = photo ? await saveReviewImage(photo) : null;
  const held = moderationReason(input, order.playerName);
  try {
    const r = await prisma.review.create({
      data: {
        orderId: order.id,
        rating: input.rating,
        text: input.text,
        showNick: input.showNick,
        nick: order.playerName,
        playerLast4: order.playerId.slice(-4),
        diamonds: order.diamonds,
        imageFile,
        status: held ? 'HELD' : 'PUBLISHED',
        heldReason: held,
      },
    });
    if (held) logger.info({ reviewId: r.id }, 'Reseña para moderar en el panel');
    return { ...toPublicReview(r), published: !held };
  } catch (err) {
    await deleteReviewImage(imageFile);
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError(409, 'CONFLICT', 'Ya dejaste tu reseña de este pedido');
    }
    throw err;
  }
}

/** Reseñas publicadas (las últimas 30) y el promedio para el inicio. */
export async function listPublicReviews() {
  const [rows, stats] = await Promise.all([
    prisma.review.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.review.aggregate({
      where: { status: 'PUBLISHED' },
      _avg: { rating: true },
      _count: true,
    }),
  ]);
  return {
    reviews: rows.map(toPublicReview),
    count: stats._count,
    average: stats._avg.rating ? Math.round(stats._avg.rating * 10) / 10 : null,
  };
}
