import { Router } from 'express';
import { imageUpload } from '../../middlewares/image-upload.js';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import { MAX_REVIEW_IMAGE_BYTES } from '../media/review-image.js';
import { orderCodeSchema } from '../orders/orders.schemas.js';
import { reviewInputSchema } from './review.schemas.js';
import { createReview, listPublicReviews } from './review.service.js';

export const reviewsRouter = Router();
reviewsRouter.get('/', createRateLimiter(60), async (_req, res) => {
  sendOk(res, await listPublicReviews());
});

/** Se monta en /api/orders/:code/review. Foto opcional en el campo `photo` (hasta 5 MB). */
export const orderReviewRouter = Router({ mergeParams: true });
orderReviewRouter.post(
  '/',
  createRateLimiter(5),
  imageUpload('photo', MAX_REVIEW_IMAGE_BYTES, 'La foto'),
  async (req, res) => {
    const code = orderCodeSchema.parse((req.params as { code?: string }).code);
    const review = await createReview(
      code,
      reviewInputSchema.parse(req.body ?? {}),
      req.file?.buffer,
    );
    sendOk(res, review, 201);
  },
);
