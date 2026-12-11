import request from 'supertest';
import { expect, test } from 'vitest';
import { now, useEventFixtures } from '../../../test/event-fixtures.js';

const { app, token, seedEvent } = useEventFixtures();

async function search(query: object = {}) {
  return request(app)
    .get('/api/events/search')
    .set('Authorization', `Bearer ${await token('USER')}`)
    .query(query);
}

test('combines filters with AND and paginates the matching results', async () => {
  const later = await seedEvent('LATER', {
    startTime: new Date('2030-06-03T23:59:59.999Z'),
    priceInCents: 3000,
  });
  const earlier = await seedEvent('EARLIER', {
    startTime: new Date('2030-06-02T00:00:00Z'),
    priceInCents: 2000,
  });
  await seedEvent('OTHER-NAME', { name: 'Autumn Festival' });
  await seedEvent('OTHER-VENUE', { venue: 'Uptown Theatre' });
  await seedEvent('OTHER-CATEGORY', { category: 'sports' });
  await seedEvent('TOO-EARLY', { startTime: new Date('2030-06-01T23:59:59Z') });
  await seedEvent('TOO-LATE', { startTime: new Date('2030-06-04T00:00:00Z') });
  await seedEvent('TOO-CHEAP', { priceInCents: 1999 });
  await seedEvent('TOO-EXPENSIVE', { priceInCents: 3001 });

  const query = {
    name: 'CONCERT',
    venue: 'side hall',
    category: 'concert',
    from: '2030-06-02',
    to: '2030-06-03',
    minPrice: '2000',
    maxPrice: '3000',
    pageSize: '1',
  };
  const first = await search(query);
  const second = await search({ ...query, page: '2' });

  expect(first.status).toBe(200);
  expect(first.body).toMatchObject({
    items: [{ id: earlier.id }],
    total: 2,
    page: 1,
    pageSize: 1,
  });
  expect(second.status).toBe(200);
  expect(second.body).toMatchObject({
    items: [{ id: later.id }],
    total: 2,
    page: 2,
    pageSize: 1,
  });
});

test('excludes events that have started even when the date range includes them', async () => {
  await seedEvent('PAST', { startTime: new Date('2030-06-01T11:59:59Z') });
  await seedEvent('NOW', { startTime: new Date(now) });
  const upcoming = await seedEvent('UPCOMING');

  const response = await search({ from: '2030-06-01T00:00:00Z' });

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({
    items: [{ id: upcoming.id }],
    total: 1,
  });
});

test('treats SQL wildcard characters in names as literal text', async () => {
  const match = await seedEvent('LITERAL', { name: '100%_Live' });
  await seedEvent('OTHER', { name: '100xLive' });

  const response = await search({ name: '%_' });

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({ items: [{ id: match.id }], total: 1 });
});

test.each([
  { from: '2030-06-04', to: '2030-06-03' },
  { minPrice: '1', maxPrice: '0' },
  { from: 'tomorrow' },
  { to: '2030-02-30' },
  { category: 'music' },
  { minPrice: '-1' },
  { maxPrice: '1.5' },
  { pageSize: '101' },
])('rejects invalid search filters %o', async (query) => {
  const response = await search(query);
  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_ERROR');
});

test('requires authentication to search events', async () => {
  expect((await request(app).get('/api/events/search')).status).toBe(401);
});
