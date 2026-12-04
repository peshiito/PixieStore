import { z } from 'zod';

const money = z.coerce.number().nonnegative();
/** CUIL: Chytapay lo manda como número o texto. Un valor raro nunca rechaza el aviso: queda vacío. */
const digits = z
  .union([z.string().max(30), z.number().nonnegative()])
  .transform((v) => (typeof v === 'number' && !Number.isSafeInteger(v) ? null : String(v)))
  .nullish()
  .catch(null);

/** Cuerpo de los avisos que usamos (Chytapay puede mandar campos de más: se ignoran). */
export const paymentReceivedSchema = z.object({
  event: z.literal('payment_request.payment_received'),
  livemode: z.boolean(),
  referenceId: z.string().min(1).max(100),
  // total_payment, partial_payment, overdue…: solo el total por el monto exacto se aprueba solo.
  stateType: z.string().max(40),
  requestedAmount: money,
  paidAmount: money,
  thisPaymentAmount: money.optional(),
  reconciledPayerCuil: digits,
});

export const expiredSchema = z.object({
  event: z.literal('payment_request.expired'),
  livemode: z.boolean(),
  referenceId: z.string().min(1).max(100),
});

export type PaymentReceived = z.infer<typeof paymentReceivedSchema>;

/** Del que paga se guarda solo "CUIL …1234". */
export const maskedCuil = (cuil: string | null | undefined) =>
  cuil && cuil.length >= 4 ? `CUIL …${cuil.slice(-4)}` : null;
