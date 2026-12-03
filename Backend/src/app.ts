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
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';

/** Arma la app de Express. Separada de server.ts para poder testearla sin abrir un puerto. */
export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',') }));
  app.use(express.json({ limit: '16kb' }));
  app.use(pinoHttp({ logger }));

  app.use('/api/health', healthRouter);
  app.use('/api/packages', packagesRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/players', playersRouter);
  // Pago simulado: nunca existe en producción ni fuera del modo mock.
  if (env.PAYMENTS_MODE === 'mock' && env.NODE_ENV !== 'production') {
    app.use('/api/dev', devRouter);
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
