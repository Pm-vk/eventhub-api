import { Prisma, type Booking, type PrismaClient } from '@prisma/client';
import {
  ConflictError,
  ForbiddenError,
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

type CancelledBookingView = BookingView & { cancelledAt: Date };

type BookingWithEvent = BookingView & {
  event: { name: string; venue: string; startsAt: Date };
};

type EventSeats = { id: number; seatsAvailable: number };

export interface BookingRepository {
  book(input: ReserveSeats): Promise<BookingView>;
  addSeats(eventId: number, seats: number): Promise<EventSeats>;
  listForUser(userId: number): Promise<BookingWithEvent[]>;
  cancel(
    bookingId: number,
    userId: number,
    now: Date,
  ): Promise<CancelledBookingView>;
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

async function incrementAvailableSeats(
  db: Prisma.TransactionClient,
  eventId: number,
  seats: number,
  beforeStart?: Date,
) {
  const cutoff =
    beforeStart === undefined
      ? Prisma.empty
      : Prisma.sql`AND starts_at > ${beforeStart}::timestamptz`;
  const [event] = await db.$queryRaw<EventSeats[]>`
    UPDATE events
    SET seats_available = seats_available + ${seats}::integer
    WHERE id = ${eventId}::integer
      AND seats_available <= ${MAX_DATABASE_INT - seats}::integer
      ${cutoff}
    RETURNING id, seats_available AS "seatsAvailable"
  `;
  if (event) return event;

  const current = await db.event.findUnique({
    where: { id: eventId },
    select: { startTime: true },
  });
  if (!current) throw new NotFoundError('Event not found');
  if (beforeStart !== undefined && current.startTime <= beforeStart) {
    throw new ValidationError('Event has already started');
  }
  throw new ValidationError('Available seats exceed the supported amount');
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

  addSeats(eventId: number, seats: number) {
    return incrementAvailableSeats(this.db, eventId, seats);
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

  async cancel(bookingId: number, userId: number, now: Date) {
    return this.db.$transaction(
      async (tx) => {
        const [booking] = await tx.booking.updateManyAndReturn({
          where: { id: bookingId, userId, status: 'CONFIRMED' },
          data: { status: 'CANCELLED', cancelledAt: now },
        });

        if (!booking) {
          const current = await tx.booking.findUnique({
            where: { id: bookingId },
            select: { userId: true },
          });
          if (!current) throw new NotFoundError('Booking not found');
          if (current.userId !== userId) {
            throw new ForbiddenError('Only the booking owner can cancel it');
          }
          throw new ConflictError('Booking is already cancelled');
        }

        await incrementAvailableSeats(
          tx,
          booking.eventId,
          booking.tickets,
          now,
        );
        return { ...toBookingView(booking), cancelledAt: now };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }
}
