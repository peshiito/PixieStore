import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .email()
    .max(191)
    .transform((e) => e.toLowerCase()),
  password: z.string().min(1).max(200),
});

export const MIN_PASSWORD = 12;
export const passwordSchema = z.string().min(MIN_PASSWORD, 'Mínimo 12 caracteres').max(200);

export const changePasswordSchema = z.object({
  current: z.string().min(1).max(200),
  next: passwordSchema,
});
