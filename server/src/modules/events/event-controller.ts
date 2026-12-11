import type { RequestHandler } from 'express';
import { ValidationError } from '../../common/errors/domain-errors.js';
import { eventInput } from './event-input.js';
import type { EventService } from './event-service.js';

export function createEvent(service: EventService): RequestHandler {
  return async (request, response) => {
    const result = eventInput.safeParse(request.body);
    if (!result.success)
      throw new ValidationError(result.error.issues[0].message);

    const event = await service.create(result.data);
    response.status(201).json(event);
  };
}
