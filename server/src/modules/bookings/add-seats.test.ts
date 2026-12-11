import request from 'supertest';
import { expect, test } from 'vitest';
import { useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, seedEvent } = useEventFixtures();

async function add(
  id: number,
  seats: unknown,
  role: 'ADMIN' | 'USER' = 'ADMIN',
) {
  return request(app)
    .post(`/api/events/${id}/add-seats`)
    .set('Authorization', `Bearer ${await token(role)}`)
    .send({ seats });
}

test('lets an ADMIN increase the available seats', async () => {
  const event = await seedEvent('ADD', { seatsAvailable: 2 });

  const response = await add(event.id, 3);

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ id: event.id, seatsAvailable: 5 });
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 5 });
});

test('does not lose either of two concurrent additions', async () => {
  const event = await seedEvent('ADD-RACE', { seatsAvailable: 2 });
  const authorization = `Bearer ${await token('ADMIN')}`;

  const responses = await Promise.all(
    [3, 4].map((seats) =>
      request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', authorization)
        .send({ seats }),
    ),
  );

  expect(responses.map(({ status }) => status)).toEqual([200, 200]);
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 9 });
});

test('rejects a USER and requires an authenticated request', async () => {
  const event = await seedEvent('FORBIDDEN', { seatsAvailable: 2 });

  expect((await add(event.id, 1, 'USER')).status).toBe(403);
  const anonymous = await request(app)
    .post(`/api/events/${event.id}/add-seats`)
    .send({ seats: 1 });
  expect(anonymous.status).toBe(401);
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 2 });
});

test.each([0, -1, 1.5, '2'])('rejects invalid seat count %o', async (seats) => {
  const event = await seedEvent('BAD-COUNT', { seatsAvailable: 2 });

  const response = await add(event.id, seats);

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 2 });
});

test('returns 404 for an unknown event', async () => {
  const response = await add(999, 1);
  expect(response.status).toBe(404);
  expect(response.body.error.message).toBe('Event not found');
});

test('rejects adding more seats than the database can store', async () => {
  const seatsAvailable = 2_147_483_647;
  const event = await seedEvent('FULL-RANGE', { seatsAvailable });

  const response = await add(event.id, 1);

  expect(response.status).toBe(400);
  expect(response.body.error.message).toBe(
    'Available seats exceed the supported amount',
  );
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable });
});
