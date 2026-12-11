import { Prisma, type Event, type PrismaClient } from '@prisma/client';
import { ConflictError } from '../../common/errors/domain-errors.js';
import type { EventDetails } from './event-input.js';

type EventView = Omit<EventDetails, 'category'> & {
  id: number;
  category: string;
};

export interface EventRepository {
  create(details: EventDetails): Promise<EventView>;
}

function toEventView(row: Event): EventView {
  const { startTime, priceInCents, ...fields } = row;
  return { ...fields, startsAt: startTime, priceCents: priceInCents };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(details: EventDetails) {
    const { startsAt, priceCents, ...fields } = details;
    try {
      const row = await this.db.event.create({
        data: { ...fields, startTime: startsAt, priceInCents: priceCents },
      });
      return toEventView(row);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes('code')
      ) {
        throw new ConflictError('Event code is already in use');
      }
      throw error;
    }
  }
}
