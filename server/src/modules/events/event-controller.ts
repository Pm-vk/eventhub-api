import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ValidationError } from '../../common/errors/domain-errors.js';
import {
  eventId,
  eventInput,
  paginationInput,
  searchInput,
} from './event-input.js';
import type { EventService } from './event-service.js';

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new ValidationError(result.error.issues[0].message);
  return result.data;
}

export function createEvent(service: EventService): RequestHandler {
  return async (request, response) => {
    const event = await service.create(parse(eventInput, request.body));
    response.status(201).json(event);
  };
}

export function updateEvent(service: EventService): RequestHandler {
  return async (request, response) => {
    const id = parse(eventId, request.params.id);
    const event = await service.update(id, parse(eventInput, request.body));
    response.json(event);
  };
}

export function deleteEvent(service: EventService): RequestHandler {
  return async (request, response) => {
    await service.delete(parse(eventId, request.params.id));
    response.status(204).end();
  };
}

export function listEvents(service: EventService): RequestHandler {
  return async (request, response) => {
    const page = await service.list(parse(paginationInput, request.query));
    response.json(page);
  };
}

export function searchEvents(service: EventService): RequestHandler {
  return async (request, response) => {
    const page = await service.list(parse(searchInput, request.query));
    response.json(page);
  };
}
