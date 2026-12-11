import request from 'supertest';
import { expect, test } from 'vitest';
import { useHttpFixture } from '../../../test/http-fixture.js';
import { createApp } from '../../app.js';

const { config, db } = useHttpFixture();
const app = createApp(config, db);

test.each(['/missing', '/api/events/missing', '/api/bookings/missing'])(
  'returns the consistent JSON 404 for %s',
  async (path) => {
    const response = await request(app).get(path);

    expect(response.status).toBe(404);
    expect(response.type).toBe('application/json');
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Resource not found' },
    });
  },
);

test('returns the same 404 for an unknown auth route with a malformed body', async () => {
  const response = await request(app)
    .post('/api/auth/missing')
    .set('Content-Type', 'application/json')
    .send('{"password":"private-value"');

  expect(response.status).toBe(404);
  expect(response.body).toEqual({
    error: { code: 'NOT_FOUND', message: 'Resource not found' },
  });
});

test('returns the consistent JSON 400 for malformed JSON on a known route', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('{"password":"private-value"');

  expect(response.status).toBe(400);
  expect(response.type).toBe('application/json');
  expect(response.body).toEqual({
    error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON' },
  });
});
