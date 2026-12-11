import { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { ForbiddenError, UnauthorizedError } from '../errors/domain-errors.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: { id: number; role: UserRole };
  }
}

const tokenClaims = z.object({
  sub: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int32().positive()),
  role: z.enum(UserRole),
  exp: z.number().int().positive(),
});

export function authenticate(secret: string): RequestHandler {
  return (request, _response, next) => {
    const token = /^Bearer +(\S+)$/i.exec(
      request.get('authorization') ?? '',
    )?.[1];
    if (!token) throw new UnauthorizedError();

    let decoded: unknown;
    try {
      decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }

    const claims = tokenClaims.safeParse(decoded);
    if (!claims.success)
      throw new UnauthorizedError('Invalid or expired token');

    request.user = { id: claims.data.sub, role: claims.data.role };
    next();
  };
}

export function requireRole(role: UserRole): RequestHandler {
  return (request, _response, next) => {
    if (!request.user) throw new UnauthorizedError();
    if (request.user.role !== role) throw new ForbiddenError();
    next();
  };
}
