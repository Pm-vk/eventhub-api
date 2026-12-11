import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, expect, test } from 'vitest';
import { createApp } from './app.js';

const DATABASE_URL = 'postgresql://unused:unused@127.0.0.1:5432/unused';
const db = new PrismaClient({ datasourceUrl: DATABASE_URL });
const app = createApp(
  {
    PORT: 3000,
    DATABASE_URL,
    JWT_SECRET: 'unused'.repeat(6),
    JWT_EXPIRES_IN: 3600,
  },
  db,
);

afterAll(() => db.$disconnect());

test('GET /health returns 200 and an ok status', async () => {
  const response = await request(app).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
