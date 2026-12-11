import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, clock, token, user, seedEvent } = useEventFixtures();

async function myBookings() {
  return request(app)
    .get('/api/bookings/me')
    .set('Authorization', `Bearer ${await token('USER')}`);
}

test('returns only the caller’s bookings, newest first with event details', async () => {
  const buyer = await user('USER');
  const other = await user('ADMIN');
  const event = await seedEvent('MY-TICKETS', { priceInCents: 9999 });
  const started = await seedEvent('STARTED', { startTime: new Date(now) });
  const data = {
    userId: buyer.id,
    eventId: event.id,
    tickets: 2,
    totalPriceInCents: 2500,
  };
  const old = await db.booking.create({
    data: { ...data, bookedTime: new Date('2030-05-31T11:00:00Z') },
  });
  const active = await db.booking.create({
    data: { ...data, bookedTime: new Date(now) },
  });
  const cancelled = await db.booking.create({
    data: { ...data, bookedTime: new Date(now), status: 'CANCELLED' },
  });
  const past = await db.booking.create({
    data: {
      ...data,
      eventId: started.id,
      bookedTime: new Date('2030-05-31T12:00:00Z'),
    },
  });
  await db.booking.create({
    data: { ...data, userId: other.id, bookedTime: new Date(now) },
  });

  const response = await myBookings();

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject([
    { id: cancelled.id, canCancel: false },
    {
      id: active.id,
      userId: buyer.id,
      eventId: event.id,
      tickets: 2,
      totalPriceCents: 2500,
      bookedAt: now,
      status: 'CONFIRMED',
      event: {
        name: event.name,
        venue: event.venue,
        startsAt: event.startTime.toISOString(),
      },
      canCancel: true,
    },
    { id: past.id, canCancel: false },
    { id: old.id, canCancel: true },
  ]);
});

test('updates canCancel when the clock reaches the event start', async () => {
  const buyer = await user('USER');
  const event = await seedEvent('CLOCK');
  await db.booking.create({
    data: {
      userId: buyer.id,
      eventId: event.id,
      tickets: 1,
      totalPriceInCents: 2500,
    },
  });

  const before = await myBookings();
  expect(before.status).toBe(200);
  expect(before.body).toMatchObject([{ canCancel: true }]);

  clock.set(event.startTime);
  const after = await myBookings();
  expect(after.status).toBe(200);
  expect(after.body).toMatchObject([{ canCancel: false }]);
});

test('returns an empty array when the caller has no bookings', async () => {
  const response = await myBookings();

  expect(response.status).toBe(200);
  expect(response.body).toEqual([]);
});

test('requires authentication to read my bookings', async () => {
  expect((await request(app).get('/api/bookings/me')).status).toBe(401);
});
