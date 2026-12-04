import type { Review } from '../../generated/prisma/client.js';
import { reviewImageUrl } from '../media/review-image.js';

/** Lo que se muestra en la tienda: nada privado (ni teléfono ni ID completo). */
export function toPublicReview(r: Review) {
  return {
    id: r.id,
    rating: r.rating,
    text: r.text,
    name: r.showNick && r.nick ? r.nick : `Jugador …${r.playerLast4}`,
    diamonds: r.diamonds,
    image: reviewImageUrl(r.imageFile),
    createdAt: r.createdAt.toISOString(),
  };
}
