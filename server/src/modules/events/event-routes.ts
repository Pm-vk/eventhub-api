import { json, Router } from 'express';
import { requireRole } from '../../common/middleware/auth-middleware.js';
import {
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from './event-controller.js';
import type { EventService } from './event-service.js';

export function eventRoutes(service: EventService) {
  const router = Router();
  const admin = requireRole('ADMIN');
  const parseBody = json();

  router.get('/', listEvents(service));
  router.get('/search', searchEvents(service));
  router.post('/', admin, parseBody, createEvent(service));

  router.put('/:id', admin, parseBody, updateEvent(service));

  router.delete('/:id', admin, deleteEvent(service));

  return router;
}
