import express, { Router, type Request, type Response } from 'express';
import { handleChytapayWebhook } from './webhook.service.js';

export const chytapayWebhookRouter = Router();

/** Avisos de Chytapay. El cuerpo se lee CRUDO (la firma es sobre los bytes exactos). */
chytapayWebhookRouter.post(
  '/',
  express.raw({ type: '*/*', limit: '50kb' }),
  async (req: Request, res: Response) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const status = await handleChytapayWebhook({
      raw,
      signature: req.get('X-Chytapay-Signature'),
      webhookId: req.get('X-Chytapay-Webhook-Id'),
      test: req.get('X-Chytapay-Webhook-Test') === 'true',
    });
    res.status(status).json({ received: status === 200 });
  },
);
