import request from 'supertest';
import { expect, test } from 'vitest';
import { useHttpFixture } from '../../../test/http-fixture.js';
import { createApp } from '../../app.js';

const { config, db } = useHttpFixture();
const limited = {
  ...config,
  RATE_LIMIT_WINDOW_MS: 60_000,
  AUTH_RATE_LIMIT_MAX: 2,
  GLOBAL_RATE_LIMIT_MAX: 4,
};

test('login and register share a stricter POST limit per IP', async () => {
  const client = request(createApp(limited, db));

  expect((await client.post('/api/auth/login').send({})).status).toBe(400);
  expect((await client.post('/api/auth/register').send({})).status).toBe(400);

  const blocked = await client.post('/API/AUTH/LOGIN/').send({});
  expect(blocked.status).toBe(429);
  expect(blocked.headers['retry-after']).toMatch(/^\d+$/);
  expect(blocked.body).toEqual({
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Try again later.',
    },
  });
  expect((await client.get('/api/auth/login')).status).toBe(404);
});

test('the looser global quota counts requests across routes and leaves liveness available', async () => {
  const client = request(createApp(limited, db));

  for (let attempt = 0; attempt < 4; attempt++) {
    expect((await client.get(`/missing-${attempt}`)).status).toBe(404);
  }

  const blocked = await client.get('/another-missing-route');
  expect(blocked.status).toBe(429);
  expect(blocked.body.error.code).toBe('RATE_LIMITED');
  expect((await client.get('/health')).status).toBe(200);
});

test.each([
  { hops: 1, otherClientStatus: 400 },
  { hops: 0, otherClientStatus: 429 },
])(
  'scopes the IP quota with TRUST_PROXY=$hops',
  async ({ hops, otherClientStatus }) => {
    const config = { ...limited, TRUST_PROXY: hops };
    const client = request(createApp(config, db));
    const login = (forwardedFor: string) =>
      client
        .post('/api/auth/login')
        .set('X-Forwarded-For', forwardedFor)
        .send({});

    expect((await login('203.0.113.1, 198.51.100.10')).status).toBe(400);
    expect((await login('203.0.113.2, 198.51.100.10')).status).toBe(400);
    expect((await login('203.0.113.3, 198.51.100.10')).status).toBe(429);
    expect((await login('203.0.113.3, 198.51.100.20')).status).toBe(
      otherClientStatus,
    );
  },
);
