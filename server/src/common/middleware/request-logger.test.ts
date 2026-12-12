import request from 'supertest';
import { expect, test } from 'vitest';
import { useHttpFixture } from '../../../test/http-fixture.js';
import { createApp } from '../../app.js';

const { config, db } = useHttpFixture();
const origin = 'https://frontend.example.test';

test('assigns and exposes a fresh request id for each response', async () => {
  const app = createApp({ ...config, CORS_ORIGINS: [origin] }, db);
  const first = await request(app)
    .get('/health')
    .set('Origin', origin)
    .set('X-Request-Id', 'untrusted-client-id');
  const second = await request(app).get('/missing-route');

  expect(first.headers['x-request-id'] ?? '').toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(second.headers['x-request-id']).toEqual(expect.any(String));
  expect(second.headers['x-request-id']).not.toBe(
    first.headers['x-request-id'],
  );
  expect(first.headers['access-control-expose-headers']).toContain(
    'X-Request-Id',
  );
});

test('logs a structured completion record without request credentials', async () => {
  const lines: string[] = [];
  const app = createApp({ ...config, TRUST_PROXY: 1 }, db, undefined, {
    write(line: string) {
      lines.push(line);
    },
  });

  const response = await request(app)
    .post('/api/auth/login?token=query-secret')
    .set('X-Forwarded-For', '203.0.113.5, 198.51.100.10')
    .set('Authorization', 'Bearer bearer-secret')
    .set('Cookie', 'session=cookie-secret')
    .send({ email: 'invalid-email', password: 'body-secret' });

  expect(response.status).toBe(400);
  expect(lines).toHaveLength(1);
  expect(JSON.parse(lines[0])).toMatchObject({
    req: {
      id: response.headers['x-request-id'],
      method: 'POST',
      ip: '198.51.100.10',
      path: '/api/auth/login',
    },
    res: { statusCode: 400 },
    responseTime: expect.any(Number),
  });
  expect(lines[0]).not.toMatch(
    /query-secret|bearer-secret|cookie-secret|body-secret/,
  );
});
