import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, clock, token, user, seedEvent } = useEventFixtures();

async function confirmedBooking(seatsAvailable = 3) {
  const buyer = await user('USER');
  const event = await seedEvent('CANCEL', { seatsAvailable });
  const booking = await db.booking.create({
    data: {
      userId: buyer.id,
      eventId: event.id,
      tickets: 2,
      totalPriceInCents: 5000,
      bookedTime: new Date(now),
    },
  });
  return { event, booking };
}

async function cancel(id: number, role: 'USER' | 'ADMIN' = 'USER') {
  return request(app)
    .post(`/api/bookings/${id}/cancel`)
    .set('Authorization', `Bearer ${await token(role)}`);
}

test('cancels the caller’s booking, records the clock time, and returns its seats', async () => {
  const { event, booking } = await confirmedBooking();
  const cancelledAt = '2030-06-01T13:00:00.000Z';
  clock.set(new Date(cancelledAt));

  const response = await cancel(booking.id);

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({
    id: booking.id,
    eventId: event.id,
    tickets: 2,
    totalPriceCents: 5000,
    status: 'CANCELLED',
    cancelledAt,
  });
  const [saved] = await db.$queryRaw<{ status: string; cancelledAt: Date }[]>`
    SELECT status::text, cancelled_at AS "cancelledAt"
    FROM bookings WHERE id = ${booking.id}::integer
  `;
  expect(saved).toEqual({
    status: 'CANCELLED',
    cancelledAt: new Date(cancelledAt),
  });
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 5 });
});

test('returns 403 when another account, including ADMIN, tries to cancel', async () => {
  const { event, booking } = await confirmedBooking();

  const response = await cancel(booking.id, 'ADMIN');

  expect(response.status).toBe(403);
  expect(response.body.error.code).toBe('FORBIDDEN');
  expect(
    await db.booking.findUniqueOrThrow({ where: { id: booking.id } }),
  ).toMatchObject({ status: 'CONFIRMED' });
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 3 });
});

test('returns a booking-specific 404 when the id is unknown', async () => {
  const response = await cancel(999);

  expect(response.status).toBe(404);
  expect(response.body.error.message).toBe('Booking not found');
});

test.each([0, 1])(
  'rejects cancellation %i ms after the event start boundary',
  async (milliseconds) => {
    const { event, booking } = await confirmedBooking();
    clock.set(new Date(event.startTime.getTime() + milliseconds));

    const response = await cancel(booking.id);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Event has already started');
    expect(
      await db.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).toMatchObject({ status: 'CONFIRMED' });
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ seatsAvailable: 3 });
  },
);

test('returns 409 when the owner tries to cancel twice', async () => {
  const { event, booking } = await confirmedBooking();
  expect((await cancel(booking.id)).status).toBe(200);

  const response = await cancel(booking.id);

  expect(response.status).toBe(409);
  expect(response.body.error.message).toBe('Booking is already cancelled');
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 5 });
});

test('rolls back the status change if returning seats would overflow', async () => {
  const seatsAvailable = 2_147_483_647;
  const { event, booking } = await confirmedBooking(seatsAvailable);

  const response = await cancel(booking.id);

  expect(response.status).toBe(400);
  expect(response.body.error.message).toBe(
    'Available seats exceed the supported amount',
  );
  expect(
    await db.booking.findUniqueOrThrow({ where: { id: booking.id } }),
  ).toMatchObject({ status: 'CONFIRMED' });
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable });
});

test('requires authentication to cancel', async () => {
  expect((await request(app).post('/api/bookings/1/cancel')).status).toBe(401);
});
