import type { PrismaClient } from '@prisma/client';
import express from 'express';
import type { DestinationStream } from 'pino';
import { systemClock, type Clock } from './common/clock/clock.js';
import type { AppConfig } from './common/config/env.js';
import { NotFoundError } from './common/errors/domain-errors.js';
import { errorHandler } from './common/errors/error-handler.js';
import { databaseReadiness } from './common/health/readiness.js';
import { authenticate } from './common/middleware/auth-middleware.js';
import { createRateLimits } from './common/middleware/rate-limits.js';
import { requestLogger } from './common/middleware/request-logger.js';
import { securityMiddleware } from './common/middleware/security.js';
import { PrismaAuthRepository } from './modules/auth/auth-repository.js';
import { authRoutes } from './modules/auth/auth-routes.js';
import { AuthService } from './modules/auth/auth-service.js';
import { PrismaBookingRepository } from './modules/bookings/booking-repository.js';
import {
  bookingRoutes,
  eventBookingRoutes,
} from './modules/bookings/booking-routes.js';
import { BookingService } from './modules/bookings/booking-service.js';
import { PrismaEventRepository } from './modules/events/event-repository.js';
import { eventRoutes } from './modules/events/event-routes.js';
import { EventService } from './modules/events/event-service.js';

export function createApp(
  config: AppConfig,
  db: PrismaClient,
  clock: Clock = systemClock,
  logDestination?: DestinationStream,
) {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY ?? 0);
  app.use(requestLogger(logDestination));
  app.use(securityMiddleware(config.CORS_ORIGINS));

  app.get('/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  app.get('/health/ready', databaseReadiness(db));

  const limits = createRateLimits(config);
  app.use(limits.global);
  app.post(['/api/auth/login', '/api/auth/register'], limits.auth);

  const auth = new AuthService(new PrismaAuthRepository(db), config);
  app.use('/api/auth', authRoutes(auth));
  const events = new EventService(new PrismaEventRepository(db), clock);
  const bookings = new BookingService(new PrismaBookingRepository(db), clock);
  const authenticated = authenticate(config.JWT_SECRET);
  app.use(
    '/api/events',
    eventRoutes(events, authenticated),
    eventBookingRoutes(bookings, authenticated),
  );
  app.use('/api/bookings', bookingRoutes(bookings, authenticated));
  app.use((_request, _response, next) => next(new NotFoundError()));
  app.use(errorHandler);
  return app;
}
