import { json, Router } from 'express';
import { requireRole } from '../../common/middleware/auth-middleware.js';
import {
  addEventSeats,
  bookEvent,
  cancelBooking,
  listMyBookings,
} from './booking-controller.js';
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

export function bookingRoutes(service: BookingService) {
  const router = Router();
  router.get('/me', listMyBookings(service));
  router.post('/:id/cancel', cancelBooking(service));
  return router;
}
