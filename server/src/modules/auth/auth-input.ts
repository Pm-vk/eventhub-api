import { Buffer } from 'node:buffer';
import { z } from 'zod';

export const emailInput = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const passwordInput = z
  .string()
  .min(8)
  .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
    message: 'Password must be at most 72 bytes',
  });

export const registerInput = z.object({
  email: emailInput,
  password: passwordInput,
});
