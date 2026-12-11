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

  async listMine(userId: number) {
    const now = this.clock.now();
    const bookings = await this.repository.listForUser(userId);

    return bookings.map((booking) => ({
      ...booking,
      canCancel: booking.status === 'CONFIRMED' && booking.event.startsAt > now,
    }));
  }

  cancel(bookingId: number, userId: number) {
    return this.repository.cancel(bookingId, userId, this.clock.now());
  }
}
