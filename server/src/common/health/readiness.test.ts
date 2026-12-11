import { PrismaClient } from '@prisma/client';
import process from 'node:process';
import request from 'supertest';
import { afterAll, expect, test } from 'vitest';
import { useHttpFixture } from '../../../test/http-fixture.js';
import { createApp } from '../../app.js';

const { config, db: unavailable } = useHttpFixture();
const url = process.env.TEST_DATABASE_URL;
if (!url)
  throw new Error('Set TEST_DATABASE_URL for the PostgreSQL readiness tests');

const db = new PrismaClient({ datasourceUrl: url });
afterAll(() => db.$disconnect());

test('readiness returns 200 when PostgreSQL answers', async () => {
  const response = await request(createApp(config, db)).get('/health/ready');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});

test('readiness returns a generic 503 when PostgreSQL is unreachable', async () => {
  const response = await request(createApp(config, unavailable)).get(
    '/health/ready',
  );

  expect(response.status).toBe(503);
  expect(response.body).toEqual({
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Database unavailable' },
  });
});

test('liveness remains 200 with an unreachable database', async () => {
  const response = await request(createApp(config, unavailable)).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
