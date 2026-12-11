import type { PrismaClient } from '@prisma/client';
import type { RequestHandler } from 'express';
import { ServiceUnavailableError } from '../errors/domain-errors.js';

export function databaseReadiness(
  db: Pick<PrismaClient, '$queryRaw'>,
): RequestHandler {
  return async (_request, response) => {
    response.set('Cache-Control', 'no-store');
    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableError('Database unavailable');
    }
    response.status(200).json({ status: 'ok' });
  };
}
