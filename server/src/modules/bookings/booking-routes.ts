import { json, Router, type RequestHandler } from 'express';
import { requireRole } from '../../common/middleware/auth-middleware.js';
import {
  addEventSeats,
  bookEvent,
  cancelBooking,
  listMyBookings,
} from './booking-controller.js';
import type { BookingService } from './booking-service.js';

export function eventBookingRoutes(
  service: BookingService,
  authenticated: RequestHandler,
) {
  const router = Router();
  const parseBody = json();
  router.post('/:id/book', authenticated, parseBody, bookEvent(service));
  router.post(
    '/:id/add-seats',
    authenticated,
    requireRole('ADMIN'),
    parseBody,
    addEventSeats(service),
  );
  return router;
}

export function bookingRoutes(
  service: BookingService,
  authenticated: RequestHandler,
) {
  const router = Router();
  router.get('/me', authenticated, listMyBookings(service));
  router.post('/:id/cancel', authenticated, cancelBooking(service));
  return router;
}
