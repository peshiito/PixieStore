import { z } from 'zod';

export const USERNAME_RE = /^[a-z0-9._-]{3,40}$/;
export const MIN_RESELLER_PASSWORD = 10;

/** Usuario o email (en minúsculas). */
export const resellerLoginSchema = z.object({
  login: z
    .string()
    .trim()
    .min(3)
    .max(191)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(200),
});

export const resellerPasswordSchema = z
  .string()
  .min(MIN_RESELLER_PASSWORD, `Mínimo ${MIN_RESELLER_PASSWORD} caracteres`)
  .max(200);

export const changeResellerPasswordSchema = z.object({
  current: z.string().min(1).max(200),
  next: resellerPasswordSchema,
});
