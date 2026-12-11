import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, user, seedEvent } = useEventFixtures();

async function book(id: number | string, tickets: unknown) {
  return request(app)
    .post(`/api/events/${id}/book`)
    .set('Authorization', `Bearer ${await token('USER')}`)
    .send({ tickets });
}

test('books seats and stores a total based on the price at booking time', async () => {
  const account = await user('USER');
  const event = await seedEvent('TICKETS', {
    seatsAvailable: 5,
    priceInCents: 1234,
  });

  const response = await book(event.id, 2);

  expect(response.status).toBe(201);
  expect(response.body).toEqual({
    id: expect.any(Number),
    userId: account.id,
    eventId: event.id,
    tickets: 2,
    totalPriceCents: 2468,
    bookedAt: now,
    status: 'CONFIRMED',
  });
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 3 });
  await db.event.update({
    where: { id: event.id },
    data: { priceInCents: 9999 },
  });
  expect(
    await db.booking.findUniqueOrThrow({ where: { id: response.body.id } }),
  ).toMatchObject({
    totalPriceInCents: 2468,
    bookedTime: new Date(now),
  });
});

test.each([0, -1, 1.5, '2', undefined])(
  'rejects invalid ticket count %o without changing seats',
  async (tickets) => {
    const event = await seedEvent('VALIDATION', { seatsAvailable: 3 });

    const response = await book(event.id, tickets);

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ seatsAvailable: 3 });
    expect(await db.booking.count()).toBe(0);
  },
);

test('returns an event-specific 404 for an unknown event', async () => {
  const response = await book(999, 1);
  expect(response.status).toBe(404);
  expect(response.body.error.message).toBe('Event not found');
});

test('rejects a malformed event id', async () => {
  expect((await book('1e2', 1)).status).toBe(400);
});

test.each([now, '2030-05-31T12:00:00.000Z'])(
  'rejects an event that starts at %s',
  async (startsAt) => {
    const event = await seedEvent('PAST', {
      startTime: new Date(startsAt),
      seatsAvailable: 3,
    });

    const response = await book(event.id, 1);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Event has already started');
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ seatsAvailable: 3 });
    expect(await db.booking.count()).toBe(0);
  },
);

test.each([0, 1])(
  'rejects a request for two tickets with %i available',
  async (seatsAvailable) => {
    const event = await seedEvent('LIMITED', { seatsAvailable });

    const response = await book(event.id, 2);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Not enough seats available');
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ seatsAvailable });
    expect(await db.booking.count()).toBe(0);
  },
);

test('rolls back the seat decrement when the booking insert fails', async () => {
  const event = await seedEvent('ROLLBACK', { seatsAvailable: 3 });
  const account = await user('USER');
  const authorization = `Bearer ${await token('USER')}`;
  await db.user.delete({ where: { id: account.id } });

  const response = await request(app)
    .post(`/api/events/${event.id}/book`)
    .set('Authorization', authorization)
    .send({ tickets: 2 });

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('UNAUTHORIZED');
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 3 });
  expect(await db.booking.count()).toBe(0);
});

test('rolls back a booking whose total exceeds the database integer range', async () => {
  const event = await seedEvent('EXPENSIVE', {
    seatsAvailable: 3,
    priceInCents: 2_147_483_647,
  });

  const response = await book(event.id, 2);

  expect(response.status).toBe(400);
  expect(response.body.error.message).toBe(
    'Booking total exceeds the supported amount',
  );
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 3 });
  expect(await db.booking.count()).toBe(0);
});

test('requires authentication to book', async () => {
  const response = await request(app)
    .post('/api/events/1/book')
    .send({ tickets: 1 });
  expect(response.status).toBe(401);
});
