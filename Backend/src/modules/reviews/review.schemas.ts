import { z } from 'zod';

// Llega como formulario (multipart): todo viene como texto.
export const reviewInputSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  text: z
    .string()
    .trim()
    .max(280)
    .optional()
    .transform((v) => v || null),
  showNick: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;
