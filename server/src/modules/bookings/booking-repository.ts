import { Prisma, type Booking, type PrismaClient } from '@prisma/client';
import {
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../common/errors/domain-errors.js';

const MAX_DATABASE_INT = 2_147_483_647;

type BookingView = {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPriceCents: number;
  bookedAt: Date;
  status: 'CONFIRMED' | 'CANCELLED';
};

type ReserveSeats = {
  eventId: number;
  userId: number;
  tickets: number;
  now: Date;
};

type BookingWithEvent = BookingView & {
  event: { name: string; venue: string; startsAt: Date };
};

type EventSeats = { id: number; seatsAvailable: number };

export interface BookingRepository {
  book(input: ReserveSeats): Promise<BookingView>;
  addSeats(eventId: number, seats: number): Promise<EventSeats>;
  listForUser(userId: number): Promise<BookingWithEvent[]>;
}

function toBookingView(booking: Booking): BookingView {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPriceCents: booking.totalPriceInCents,
    bookedAt: booking.bookedTime,
    status: booking.status,
  };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  async book({ eventId, userId, tickets, now }: ReserveSeats) {
    try {
      const booking = await this.db.$transaction(
        async (tx) => {
          const [event] = await tx.$queryRaw<{ priceCents: number }[]>`
            UPDATE events
            SET seats_available = seats_available - ${tickets}::integer
            WHERE id = ${eventId}::integer
              AND seats_available >= ${tickets}::integer
              AND starts_at > ${now}::timestamptz
            RETURNING price_cents AS "priceCents"
          `;

          if (!event) {
            const current = await tx.event.findUnique({
              where: { id: eventId },
              select: { startTime: true },
            });
            if (!current) throw new NotFoundError('Event not found');
            if (current.startTime <= now) {
              throw new ValidationError('Event has already started');
            }
            throw new ValidationError('Not enough seats available');
          }

          const totalPriceInCents = event.priceCents * tickets;
          if (totalPriceInCents > MAX_DATABASE_INT) {
            throw new ValidationError(
              'Booking total exceeds the supported amount',
            );
          }

          return tx.booking.create({
            data: {
              userId,
              eventId,
              tickets,
              totalPriceInCents,
              bookedTime: now,
              status: 'CONFIRMED',
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );

      return toBookingView(booking);
    } catch (error) {
      // The event row remains locked until commit, so only the user FK can fail.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new UnauthorizedError('Booking account no longer exists');
      }
      throw error;
    }
  }

  async addSeats(eventId: number, seats: number) {
    const [event] = await this.db.$queryRaw<EventSeats[]>`
      UPDATE events
      SET seats_available = seats_available + ${seats}::integer
      WHERE id = ${eventId}::integer
        AND seats_available <= ${MAX_DATABASE_INT - seats}::integer
      RETURNING id, seats_available AS "seatsAvailable"
    `;
    if (event) return event;

    const current = await this.db.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });
    if (!current) throw new NotFoundError('Event not found');
    throw new ValidationError('Available seats exceed the supported amount');
  }

  async listForUser(userId: number) {
    const bookings = await this.db.booking.findMany({
      where: { userId },
      orderBy: [{ bookedTime: 'desc' }, { id: 'desc' }],
      include: {
        event: { select: { name: true, venue: true, startTime: true } },
      },
    });

    return bookings.map((booking) => ({
      ...toBookingView(booking),
      event: {
        name: booking.event.name,
        venue: booking.event.venue,
        startsAt: booking.event.startTime,
      },
    }));
  }
}
