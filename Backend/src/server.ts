import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { startJobs } from './jobs/index.js';

const server = createApp().listen(env.PORT, () => {
  logger.info(
    `API en http://localhost:${env.PORT} (entrega=${env.FULFILLMENT_MODE}, JADH=${env.JADH_MODE})`,
  );
});
const stopJobs = startJobs();

/** Apagado prolijo: deja de aceptar conexiones y cierra la DB. */
function shutdown(signal: string): void {
  logger.info(`${signal} recibido, cerrando...`);
  stopJobs();
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
