import request from 'supertest';
import { expect, test } from 'vitest';
import { useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, user, seedEvent } = useEventFixtures();

test('twenty simultaneous bookings sell exactly ten seats', async () => {
  const event = await seedEvent('LIMITED', { seatsAvailable: 10 });
  const buyer = await user('USER');
  const authorization = `Bearer ${await token('USER')}`;

  const responses = await Promise.all(
    Array.from({ length: 20 }, () =>
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', authorization)
        .send({ tickets: 1 }),
    ),
  );

  expect(responses.map(({ status }) => status).sort()).toEqual([
    ...Array(10).fill(201),
    ...Array(10).fill(400),
  ]);
  const rejections = responses.filter(({ status }) => status === 400);
  for (const response of rejections) {
    expect(response.body.error.message).toBe('Not enough seats available');
  }
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({
    seatsAvailable: 0,
  });
  const bookings = await db.booking.findMany({ where: { eventId: event.id } });
  expect(bookings).toHaveLength(10);
  for (const booking of bookings) {
    expect(booking).toMatchObject({
      userId: buyer.id,
      tickets: 1,
      status: 'CONFIRMED',
    });
  }
});
