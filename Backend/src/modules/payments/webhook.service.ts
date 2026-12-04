import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { expectedLivemode, webhookSecret } from '../../integrations/chytapay/chy.factory.js';
import { verifySignature } from '../../integrations/chytapay/chy.signature.js';
import { onExpired, onPaymentReceived } from './webhook-payment.js';
import { expiredSchema, paymentReceivedSchema } from './webhook.payload.js';

export interface IncomingWebhook {
  raw: Buffer;
  signature?: string | undefined;
  webhookId?: string | undefined;
  test?: boolean;
  nowS?: number;
}

/**
 * Un aviso de Chytapay. Devuelve el status HTTP: 401 si la firma no es válida (Chytapay reintenta),
 * 200 si se procesó, se ignoró o ya se había recibido. Un error inesperado sube como 500.
 */
export async function handleChytapayWebhook(w: IncomingWebhook): Promise<number> {
  const secret = webhookSecret();
  const now = w.nowS ?? Math.floor(Date.now() / 1000);
  const v1 = secret ? verifySignature(w.signature, w.raw, secret, now) : null;
  if (!v1) {
    const why = !secret
      ? 'sin secreto cargado'
      : w.signature
        ? 'firma inválida o vieja'
        : 'sin firma';
    logger.warn({ why }, 'Aviso de Chytapay rechazado');
    return 401;
  }
  const body = JSON.parse(w.raw.toString('utf8')) as Record<string, unknown>;
  if (w.test || body['test'] === true) return 200; // prueba al registrar la URL: no se procesa
  const event = String(body['event'] ?? '');
  if (!w.webhookId || body['livemode'] !== expectedLivemode()) {
    logger.warn({ event, livemode: body['livemode'] }, 'Aviso de Chytapay ignorado');
    return 200;
  }
  const referenceId = typeof body['referenceId'] === 'string' ? body['referenceId'] : null;
  // Se registra ANTES de procesar: el índice único (id y firma) frena reintentos y reenvíos.
  const seen = await prisma.chytapayWebhook
    .create({
      data: { webhookId: w.webhookId, signature: v1, event: event.slice(0, 60), referenceId },
    })
    .then(() => false)
    .catch((err: unknown) => {
      if ((err as { code?: string }).code === 'P2002') return true;
      throw err;
    });
  if (seen) return 200;
  try {
    if (event === 'payment_request.payment_received') {
      await onPaymentReceived(paymentReceivedSchema.parse(body), w.webhookId);
    } else if (event === 'payment_request.expired') {
      await onExpired(expiredSchema.parse(body).referenceId);
    }
  } catch (err) {
    // Si falla, se libera el registro para que el reintento de Chytapay lo procese.
    await prisma.chytapayWebhook.deleteMany({ where: { webhookId: w.webhookId } });
    throw err;
  }
  return 200;
}
