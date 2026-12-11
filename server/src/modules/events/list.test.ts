import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, clock, token, seedEvent } = useEventFixtures();

async function list(query: { page?: string; pageSize?: string } = {}) {
  return request(app)
    .get('/api/events')
    .set('Authorization', `Bearer ${await token('USER')}`)
    .query(query);
}

test('paginates strictly upcoming events in start-time and id order', async () => {
  const late = await seedEvent('LATE', {
    startTime: new Date('2030-06-03T12:00:00Z'),
  });
  const early = await seedEvent('EARLY');
  const sameTime = await seedEvent('SAME-TIME');
  await seedEvent('STARTING-NOW', { startTime: new Date(now) });
  await seedEvent('PAST', { startTime: new Date('2030-05-31T12:00:00Z') });

  const first = await list({ page: '1', pageSize: '2' });
  const second = await list({ page: '2', pageSize: '2' });
  const empty = await list({ page: '3', pageSize: '2' });

  expect(first.status).toBe(200);
  expect(first.body).toMatchObject({
    items: [{ id: early.id }, { id: sameTime.id }],
    total: 3,
    page: 1,
    pageSize: 2,
  });
  expect(second.status).toBe(200);
  expect(second.body).toMatchObject({
    items: [{ id: late.id }],
    total: 3,
    page: 2,
    pageSize: 2,
  });
  expect(empty.status).toBe(200);
  expect(empty.body).toEqual({ items: [], total: 3, page: 3, pageSize: 2 });
});

test('reads the clock per request and uses default pagination', async () => {
  const event = await seedEvent('FUTURE');

  const before = await list();
  expect(before.status).toBe(200);
  expect(before.body).toMatchObject({
    items: [{ id: event.id }],
    total: 1,
    page: 1,
    pageSize: 20,
  });

  clock.set(event.startTime);
  const after = await list();
  expect(after.status).toBe(200);
  expect(after.body).toEqual({ items: [], total: 0, page: 1, pageSize: 20 });
});

test.each([
  { page: '0' },
  { pageSize: '101' },
  { pageSize: '1.5' },
  { page: '2147483647', pageSize: '100' },
])('rejects invalid pagination %o', async (query) => {
  const response = await list(query);
  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
});

test('requires authentication to list events', async () => {
  const response = await request(app).get('/api/events');
  expect(response.status).toBe(401);
});
