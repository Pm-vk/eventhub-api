import request from 'supertest';
import { expect, test } from 'vitest';
import { eventBody, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, db, token, seedEvent } = useEventFixtures();

async function put(id: number | string, body = eventBody) {
  return request(app)
    .put(`/api/events/${id}`)
    .set('Authorization', `Bearer ${await token('ADMIN')}`)
    .send(body);
}

test('updates details while keeping its own trimmed code', async () => {
  const event = await seedEvent(eventBody.code);
  const response = await put(event.id, {
    ...eventBody,
    code: ' SUMMER-01 ',
    name: 'Updated Concert',
    venue: 'New Hall',
    category: 'theatre',
    startsAt: '2030-06-03T12:00:00.000Z',
    priceCents: 3500,
    seatsAvailable: 50,
  });

  expect(response.status).toBe(200);
  expect(response.body).toEqual({
    id: event.id,
    code: eventBody.code,
    name: 'Updated Concert',
    venue: 'New Hall',
    category: 'theatre',
    startsAt: '2030-06-03T12:00:00.000Z',
    priceCents: 3500,
    seatsAvailable: 50,
  });
  expect(await db.event.findUnique({ where: { id: event.id } })).toMatchObject({
    name: 'Updated Concert',
    priceInCents: 3500,
  });
});

test('rejects a code owned by a different event', async () => {
  const target = await seedEvent('TARGET');
  await seedEvent(eventBody.code);

  const response = await put(target.id);

  expect(response.status).toBe(409);
  expect(response.body.error.message).toBe('Event code is already in use');
  expect(await db.event.findUnique({ where: { id: target.id } })).toMatchObject(
    {
      code: 'TARGET',
    },
  );
});

test('returns an event-specific 404 for an unknown id', async () => {
  const response = await put(999);
  expect(response.status).toBe(404);
  expect(response.body.error.message).toBe('Event not found');
});

test('returns 400 for an invalid id', async () => {
  const response = await put('1e2');
  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
});

test('does not let a USER update an event', async () => {
  const event = await seedEvent(eventBody.code);
  const response = await request(app)
    .put(`/api/events/${event.id}`)
    .set('Authorization', `Bearer ${await token('USER')}`)
    .send(eventBody);

  expect(response.status).toBe(403);
});
