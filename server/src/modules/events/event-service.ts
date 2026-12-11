import type { Clock } from '../../common/clock/clock.js';
import { ValidationError } from '../../common/errors/domain-errors.js';
import type { EventDetails, EventSearch } from './event-input.js';
import type { EventRepository } from './event-repository.js';

export class EventService {
  constructor(
    private readonly repository: EventRepository,
    private readonly clock: Clock,
  ) {}

  create(details: EventDetails) {
    this.requireFutureStart(details.startsAt);
    return this.repository.create(details);
  }

  update(id: number, details: EventDetails) {
    this.requireFutureStart(details.startsAt);
    return this.repository.update(id, details);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  list(query: EventSearch) {
    return this.repository.list({ ...query, startsAfter: this.clock.now() });
  }

  private requireFutureStart(startsAt: Date) {
    if (startsAt <= this.clock.now()) {
      throw new ValidationError('Event start time must be in the future');
    }
  }
}
