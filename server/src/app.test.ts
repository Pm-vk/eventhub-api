import request from 'supertest';
import { expect, test } from 'vitest';
import app from './app';

test('GET /health returns 200 and an ok status', async () => {
  const response = await request(app).get('/health');

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});
