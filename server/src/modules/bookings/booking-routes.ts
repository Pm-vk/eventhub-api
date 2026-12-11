import { json, Router } from 'express';
import { requireRole } from '../../common/middleware/auth-middleware.js';
import { addEventSeats, bookEvent } from './booking-controller.js';
import type { BookingService } from './booking-service.js';

export function eventBookingRoutes(service: BookingService) {
  const router = Router();
  const parseBody = json();
  router.post('/:id/book', parseBody, bookEvent(service));
  router.post(
    '/:id/add-seats',
    requireRole('ADMIN'),
    parseBody,
    addEventSeats(service),
  );
  return router;
}
