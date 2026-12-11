import request from 'supertest';
import { expect, test } from 'vitest';
import { useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, user, seedEvent } = useEventFixtures();

async function remove(id: number, role: 'ADMIN' | 'USER' = 'ADMIN') {
  return request(app)
    .delete(`/api/events/${id}`)
    .set('Authorization', `Bearer ${await token(role)}`);
}

test('deletes an unbooked event and returns 204', async () => {
  const event = await seedEvent('UNBOOKED');

  const response = await remove(event.id);

  expect(response.status).toBe(204);
  expect(response.text).toBe('');
  expect(await db.event.findUnique({ where: { id: event.id } })).toBeNull();
});

test('returns an event-specific 404 when the event does not exist', async () => {
  const response = await remove(999);

  expect(response.status).toBe(404);
  expect(response.body.error.message).toBe('Event not found');
});

test('returns a clear 409 for an event with a booking, even if cancelled', async () => {
  const event = await seedEvent('BOOKED');
  const account = await user('USER');
  const booking = await db.booking.create({
    data: {
      eventId: event.id,
      userId: account.id,
      tickets: 1,
      totalPriceInCents: event.priceInCents,
      status: 'CANCELLED',
    },
  });

  const response = await remove(event.id);

  expect(response.status).toBe(409);
  expect(response.body).toEqual({
    error: {
      code: 'CONFLICT',
      message: 'Event cannot be deleted while it has bookings',
    },
  });
  expect(await db.event.findUnique({ where: { id: event.id } })).not.toBeNull();
  expect(
    await db.booking.findUnique({ where: { id: booking.id } }),
  ).not.toBeNull();
});

test('does not let a USER delete an event', async () => {
  const event = await seedEvent('UNBOOKED');

  expect((await remove(event.id, 'USER')).status).toBe(403);
  expect(await db.event.findUnique({ where: { id: event.id } })).not.toBeNull();
});
