import { Buffer } from 'node:buffer';
import { z } from 'zod';

export const emailInput = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

const bcryptPassword = z
  .string()
  .min(1)
  .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
    message: 'Password must be at most 72 bytes',
  });

export const passwordInput = bcryptPassword.min(8);

export const loginInput = z.object({
  email: emailInput,
  password: bcryptPassword,
});

export const registerInput = z.object({
  email: emailInput,
  password: passwordInput,
});
