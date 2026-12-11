import type { Clock } from '../../common/clock/clock.js';
import type { BookingRepository } from './booking-repository.js';

export class BookingService {
  constructor(
    private readonly repository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  book(eventId: number, userId: number, tickets: number) {
    return this.repository.book({
      eventId,
      userId,
      tickets,
      now: this.clock.now(),
    });
  }

  addSeats(eventId: number, seats: number) {
    return this.repository.addSeats(eventId, seats);
  }
}
