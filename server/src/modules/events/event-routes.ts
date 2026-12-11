import { json, Router, type RequestHandler } from 'express';
import { requireRole } from '../../common/middleware/auth-middleware.js';
import {
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from './event-controller.js';
import type { EventService } from './event-service.js';

export function eventRoutes(
  service: EventService,
  authenticated: RequestHandler,
) {
  const router = Router();
  const admin = requireRole('ADMIN');
  const parseBody = json();

  router.get('/', authenticated, listEvents(service));
  router.get('/search', authenticated, searchEvents(service));
  router.post('/', authenticated, admin, parseBody, createEvent(service));

  router.put('/:id', authenticated, admin, parseBody, updateEvent(service));

  router.delete('/:id', authenticated, admin, deleteEvent(service));

  return router;
}
