import { json, Router } from 'express';
import { bookEvent } from './booking-controller.js';
import type { BookingService } from './booking-service.js';

export function eventBookingRoutes(service: BookingService) {
  const router = Router();
  router.post('/:id/book', json(), bookEvent(service));
  return router;
}
