import { Router } from 'express';
import { env } from '../../config/env.js';
import { sendOk } from '../../shared/http/response.js';
import { publicMaintenance } from '../maintenance/maintenance.js';

/** Estado público de la tienda (el frontend muestra la pantalla de mantenimiento con esto). */
export const storeRouter = Router();
storeRouter.get('/status', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  sendOk(res, { maintenance: await publicMaintenance(), demo: Boolean(env.DEMO_MODE) });
});
