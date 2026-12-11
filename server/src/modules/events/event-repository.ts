import { Prisma, type Event, type PrismaClient } from '@prisma/client';
import {
  ConflictError,
  NotFoundError,
} from '../../common/errors/domain-errors.js';
import type { EventDetails, EventSearch, Pagination } from './event-input.js';

type EventView = Omit<EventDetails, 'category'> & {
  id: number;
  category: string;
};

type EventQuery = EventSearch & { startsAfter: Date };
type EventPage = Pagination & { items: EventView[]; total: number };

export interface EventRepository {
  create(details: EventDetails): Promise<EventView>;
  update(id: number, details: EventDetails): Promise<EventView>;
  delete(id: number): Promise<void>;
  list(query: EventQuery): Promise<EventPage>;
}

function toEventView(row: Event): EventView {
  const { startTime, priceInCents, ...fields } = row;
  return { ...fields, startsAt: startTime, priceCents: priceInCents };
}

function toEventData(details: EventDetails) {
  const { startsAt, priceCents, ...fields } = details;
  return { ...fields, startTime: startsAt, priceInCents: priceCents };
}

async function writeEvent<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') throw new NotFoundError('Event not found');

      if (error.code === 'P2003') {
        throw new ConflictError(
          'Event cannot be deleted while it has bookings',
        );
      }

      if (
        error.code === 'P2002' &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes('code')
      ) {
        throw new ConflictError('Event code is already in use');
      }
    }
    throw error;
  }
}

function partialText(value?: string): Prisma.StringFilter | undefined {
  if (value === undefined) return undefined;

  return { contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(details: EventDetails) {
    const row = await writeEvent(() =>
      this.db.event.create({ data: toEventData(details) }),
    );
    return toEventView(row);
  }

  async update(id: number, details: EventDetails) {
    const row = await writeEvent(() =>
      this.db.event.update({ where: { id }, data: toEventData(details) }),
    );
    return toEventView(row);
  }

  async delete(id: number) {
    await writeEvent(() => this.db.event.delete({ where: { id } }));
  }

  async list({
    startsAfter,
    page,
    pageSize,
    name,
    venue,
    category,
    from,
    to,
    minPrice,
    maxPrice,
  }: EventQuery) {
    const where: Prisma.EventWhereInput = {
      startTime: { gt: startsAfter, gte: from, lte: to },
      name: partialText(name),
      venue: partialText(venue),
      category,
      priceInCents: { gte: minPrice, lte: maxPrice },
    };
    const [rows, total] = await this.db.$transaction(
      [
        this.db.event.findMany({
          where,
          orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        this.db.event.count({ where }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    return { items: rows.map(toEventView), total, page, pageSize };
  }
}
