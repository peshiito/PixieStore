import { z } from 'zod';
import { USERNAME_RE } from './reseller.schemas.js';

const email = z
  .email()
  .max(191)
  .transform((e) => e.toLowerCase());

export const createResellerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_RE, '3 a 40: letras, números, punto, guion o guion bajo'),
  name: z.string().trim().min(1).max(60),
  whatsapp: z.string().trim().min(6).max(30),
  email: email.nullish(),
  notes: z.string().trim().max(300).nullish(),
});

export const updateResellerSchema = createResellerSchema.omit({ username: true }).partial();

export const resellerIdParam = z.coerce.number().int().positive();
