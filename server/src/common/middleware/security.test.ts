import request from 'supertest';
import { expect, test } from 'vitest';
import { useHttpFixture } from '../../../test/http-fixture.js';
import { createApp } from '../../app.js';

const { config, db } = useHttpFixture();
const allowedOrigin = 'https://frontend.example.test';
const app = createApp({ ...config, CORS_ORIGINS: [allowedOrigin] }, db);

test('sets Helmet security headers', async () => {
  const response = await request(app).get('/health');

  expect(response.headers['x-content-type-options']).toBe('nosniff');
  expect(response.headers['content-security-policy']).toBeDefined();
  expect(response.headers['x-powered-by']).toBeUndefined();
});

test('allows preflight and normal requests from an explicitly allowed origin', async () => {
  const preflight = await request(app)
    .options('/api/auth/login')
    .set('Origin', allowedOrigin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type');

  expect(preflight.status).toBe(204);
  expect(preflight.headers['access-control-allow-origin']).toBe(allowedOrigin);

  const response = await request(app)
    .get('/health')
    .set('Origin', allowedOrigin);
  expect(response.headers['access-control-allow-origin']).toBe(allowedOrigin);
  expect(response.headers.vary ?? '').toContain('Origin');
});

test('returns no CORS headers for a disallowed origin', async () => {
  const origin = 'https://frontend.example.test.evil.test';
  const response = await request(app).get('/health').set('Origin', origin);

  expect(response.status).toBe(200);
  expect(
    Object.keys(response.headers).filter((name) =>
      name.startsWith('access-control-'),
    ),
  ).toEqual([]);
  expect(response.headers.vary ?? '').toContain('Origin');

  const preflight = await request(app)
    .options('/api/auth/login')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST');
  expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
});
