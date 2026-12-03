import { Router } from 'express';
import { z } from 'zod';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import { playerIdSchema } from '../orders/orders.schemas.js';
import { verifyPlayer } from './players.service.js';

export const playersRouter = Router();

// 10 por minuto por conexión (además del tope global hacia JADH).
playersRouter.post('/verify', createRateLimiter(10), async (req, res) => {
  const { playerId } = z.object({ playerId: playerIdSchema }).parse(req.body);
  sendOk(res, await verifyPlayer(playerId));
});
