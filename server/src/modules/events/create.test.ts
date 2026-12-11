import request from 'supertest';
import { expect, test } from 'vitest';
import {
  eventBody,
  now,
  useEventFixtures,
} from '../../../test/event-fixtures.js';

const { app, db, token } = useEventFixtures();

async function post(body: object) {
  return request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${await token('ADMIN')}`)
    .send(body);
}

test('creates an event, trims its code, and accepts zero cents and seats', async () => {
  const response = await post({
    ...eventBody,
    code: '  SUMMER-01  ',
    priceCents: 0,
    seatsAvailable: 0,
  });

  expect(response.status).toBe(201);
  expect(response.body).toEqual({
    ...eventBody,
    id: expect.any(Number),
    priceCents: 0,
    seatsAvailable: 0,
  });
  expect(
    await db.event.findUnique({ where: { code: eventBody.code } }),
  ).toMatchObject({
    priceInCents: 0,
    seatsAvailable: 0,
  });
});

test('returns a clear 409 for a duplicate trimmed code and preserves case', async () => {
  expect((await post(eventBody)).status).toBe(201);
  const duplicate = await post({ ...eventBody, code: ' SUMMER-01 ' });
  expect(duplicate.status).toBe(409);
  expect(duplicate.body).toEqual({
    error: { code: 'CONFLICT', message: 'Event code is already in use' },
  });
  expect((await post({ ...eventBody, code: 'summer-01' })).status).toBe(201);
});

test('returns 403 when a USER tries to create an event', async () => {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${await token('USER')}`)
    .send(eventBody);

  expect(response.status).toBe(403);
  expect(response.body.error.code).toBe('FORBIDDEN');
});

test('returns 401 without a token', async () => {
  const response = await request(app).post('/api/events').send(eventBody);

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('UNAUTHORIZED');
});

test.each([
  { code: '  ' },
  { name: '' },
  { venue: '' },
  { category: 'music' },
  { startsAt: 'tomorrow' },
  { startsAt: '2030-05-31T12:00:00.000Z' },
  { startsAt: now },
  { priceCents: -1 },
  { priceCents: 0.5 },
  { seatsAvailable: -1 },
])('rejects invalid event fields %o', async (fields) => {
  const response = await post({ ...eventBody, ...fields });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
  expect(await db.event.count()).toBe(0);
});
