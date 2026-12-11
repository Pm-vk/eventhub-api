import type { Clock } from '../../common/clock/clock.js';
import { ValidationError } from '../../common/errors/domain-errors.js';
import type { EventDetails } from './event-input.js';
import type { EventRepository } from './event-repository.js';

export class EventService {
  constructor(
    private readonly repository: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(details: EventDetails) {
    if (details.startsAt <= this.clock.now()) {
      throw new ValidationError('Event start time must be in the future');
    }

    return this.repository.create(details);
  }
}
