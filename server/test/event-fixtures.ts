import type { Prisma, UserRole } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { useAuthDatabase } from './auth-database.js';
import { FakeClock } from './fake-clock.js';

export const now = '2030-06-01T12:00:00.000Z';

export const eventBody = {
  code: 'SUMMER-01',
  name: 'Summer Concert',
  venue: 'Riverside Hall',
  category: 'concert',
  startsAt: '2030-06-02T12:00:00.000Z',
  priceCents: 2500,
  seatsAvailable: 100,
};

export function useEventFixtures() {
  const { db, config } = useAuthDatabase();
  const clock = new FakeClock(new Date(now));
  const app = createApp(config, db, clock);

  beforeEach(() => clock.set(new Date(now)));

  async function user(role: UserRole) {
    const email = `${role.toLowerCase()}@events.example.test`;
    return db.user.upsert({
      where: { email },
      create: { email, role, passwordHash: 'test-fixture-hash' },
      update: {},
    });
  }

  async function token(role: UserRole) {
    const account = await user(role);
    return jwt.sign({ role }, config.JWT_SECRET, {
      algorithm: 'HS256',
      subject: String(account.id),
      expiresIn: 3600,
    });
  }

  function seedEvent(
    code: string,
    overrides: Partial<Prisma.EventCreateInput> = {},
  ) {
    return db.event.create({
      data: {
        code,
        name: eventBody.name,
        venue: eventBody.venue,
        category: eventBody.category,
        startTime: new Date(eventBody.startsAt),
        priceInCents: eventBody.priceCents,
        seatsAvailable: eventBody.seatsAvailable,
        ...overrides,
      },
    });
  }

  return { app, db, clock, user, token, seedEvent };
}
