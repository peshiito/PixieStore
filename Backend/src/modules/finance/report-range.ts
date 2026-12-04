import { z } from 'zod';

const TZ = 'America/Argentina/Buenos_Aires';
const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Día en Argentina (YYYY-MM-DD) de una fecha. */
export const arDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });

/** ?from=2026-12-01&to=2026-12-31 (días de Argentina, `to` incluido). Por defecto: el mes actual. */
export const rangeSchema = z
  .object({
    from: z.string().regex(DAY, 'Fecha inválida (ej.: 2026-12-01)').optional(),
    to: z.string().regex(DAY, 'Fecha inválida (ej.: 2026-12-31)').optional(),
  })
  .transform((q) => {
    const today = arDay(new Date());
    const from = q.from ?? `${today.slice(0, 7)}-01`;
    const to = q.to ?? today;
    return {
      from,
      to,
      // Argentina es UTC−3 todo el año (sin horario de verano).
      start: new Date(`${from}T00:00:00-03:00`),
      end: new Date(new Date(`${to}T00:00:00-03:00`).getTime() + 86_400_000),
    };
  })
  .refine((r) => r.start < r.end, { message: 'La fecha "desde" tiene que ser antes que "hasta"' })
  .refine((r) => r.end.getTime() - r.start.getTime() <= 366 * 86_400_000, {
    message: 'Como máximo un año por informe',
  });

export type ReportRange = z.infer<typeof rangeSchema>;
