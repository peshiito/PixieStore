import { logger } from './logger.js';

/**
 * Corre `task` cada `intervalMs`. Nunca superpone ejecuciones: si la anterior sigue, se saltea.
 * Devuelve una función para detenerlo.
 */
export function scheduleJob(
  name: string,
  intervalMs: number,
  task: () => Promise<unknown>,
  runOnStart = true,
): () => void {
  let running = false;
  const tick = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      await task();
    } catch (err) {
      logger.error({ err, job: name }, 'Falló un job programado');
    } finally {
      running = false;
    }
  };
  if (runOnStart) void tick();
  const timer = setInterval(() => void tick(), intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
