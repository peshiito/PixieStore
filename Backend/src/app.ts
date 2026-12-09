import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { healthRouter } from './modules/health/health.routes.js';
import { packagesRouter } from './modules/packages/packages.routes.js';
import { ordersRouter } from './modules/orders/orders.routes.js';
import { playersRouter } from './modules/players/players.routes.js';
import { devRouter } from './modules/dev/dev.routes.js';
import { chytapayWebhookRouter } from './modules/payments/webhook.routes.js';
import { orderReviewRouter, reviewsRouter } from './modules/reviews/review.routes.js';
import { revocationsRouter } from './modules/revocations/revocation.routes.js';
import { mediaRouter } from './modules/media/media.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { storeRouter } from './modules/store/store.routes.js';
import { resellersRouter } from './modules/resellers/resellers.routes.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';

/** Arma la app de Express. Separada de server.ts para poder testearla sin abrir un puerto. */
export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(','), credentials: true }));
  // Antes de express.json: la firma de Chytapay es sobre el cuerpo crudo.
  app.use('/api/webhooks/chytapay', chytapayWebhookRouter);
  app.use(express.json({ limit: '16kb' }));
  app.use(pinoHttp({ logger }));

  app.use('/api/health', healthRouter);
  app.use('/api/store', storeRouter);
  app.use('/api/packages', packagesRouter);
  app.use('/api/orders/:code/review', orderReviewRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/revocations', revocationsRouter);
  app.use('/api/media', mediaRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/resellers', resellersRouter);
  app.use('/api/players', playersRouter);
  // Simulador de Chytapay: nunca existe en producción ni fuera del modo mock.
  if (env.CHYTAPAY_MODE === 'mock' && env.NODE_ENV !== 'production') {
    app.use('/api/dev', devRouter);
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
