import { Router } from 'express';
import { createRateLimiter } from '../../middlewares/rate-limit.js';
import { sendOk } from '../../shared/http/response.js';
import {
  cartCheckSchema,
  createOrderSchema,
  orderCodeSchema,
  playerIdSchema,
} from './orders.schemas.js';
import { checkCart } from './cart-check.js';
import { createOrder, getOrder, ordersByPlayer } from './orders.service.js';

export const ordersRouter = Router();

ordersRouter.post('/', createRateLimiter(5), async (req, res) => {
  sendOk(res, await createOrder(createOrderSchema.parse(req.body)), 201);
});

// Antes de sumar al carrito: ¿alcanza el stock para todo el carrito? (sí/no, nunca el número).
// Límite bajo para que no sirva de "oráculo" del saldo probando combinaciones.
ordersRouter.post('/check', createRateLimiter(30), async (req, res) => {
  sendOk(res, await checkCart(cartCheckSchema.parse(req.body).items));
});

// Seguimiento por ID de jugador. Pocas consultas por minuto para que no se pueda barrer.
ordersRouter.get('/', createRateLimiter(10), async (req, res) => {
  sendOk(res, await ordersByPlayer(playerIdSchema.parse(req.query['playerId'])));
});

ordersRouter.get('/:code', createRateLimiter(60), async (req, res) => {
  sendOk(res, await getOrder(orderCodeSchema.parse(req.params['code'])));
});
