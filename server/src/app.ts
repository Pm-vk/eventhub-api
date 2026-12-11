import type { PrismaClient } from '@prisma/client';
import express from 'express';
import type { AppConfig } from './common/config/env.js';
import { NotFoundError } from './common/errors/domain-errors.js';
import { errorHandler } from './common/errors/error-handler.js';
import { PrismaAuthRepository } from './modules/auth/auth-repository.js';
import { authRoutes } from './modules/auth/auth-routes.js';
import { AuthService } from './modules/auth/auth-service.js';

export function createApp(config: AppConfig, db: PrismaClient) {
  const app = express();

  app.get('/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  const auth = new AuthService(new PrismaAuthRepository(db), config);
  app.use('/api/auth', express.json(), authRoutes(auth));
  app.use((_request, _response, next) => next(new NotFoundError()));
  app.use(errorHandler);
  return app;
}
