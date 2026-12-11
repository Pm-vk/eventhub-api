import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, user, seedEvent } = useEventFixtures();

test('five concurrent cancellations return the booking’s seats exactly once', async () => {
  const buyer = await user('USER');
  const event = await seedEvent('CANCEL-RACE', { seatsAvailable: 3 });
  const booking = await db.booking.create({
    data: {
      eventId: event.id,
      userId: buyer.id,
      tickets: 2,
      totalPriceInCents: 5000,
    },
  });
  const authorization = `Bearer ${await token('USER')}`;

  const responses = await Promise.all(
    Array.from({ length: 5 }, () =>
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', authorization),
    ),
  );

  expect(responses.map(({ status }) => status).sort()).toEqual([
    200, 409, 409, 409, 409,
  ]);
  const successful = responses.find(({ status }) => status === 200);
  expect(successful?.body).toMatchObject({
    id: booking.id,
    status: 'CANCELLED',
    cancelledAt: now,
  });
  for (const response of responses.filter(({ status }) => status === 409)) {
    expect(response.body.error.message).toBe('Booking is already cancelled');
  }
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({
    seatsAvailable: 5,
  });
  expect(
    await db.booking.findMany({ where: { eventId: event.id } }),
  ).toMatchObject([{ id: booking.id, status: 'CANCELLED', tickets: 2 }]);
});
