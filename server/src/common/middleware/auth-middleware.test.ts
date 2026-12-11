import { type UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { expect, test } from 'vitest';
import { useAuthDatabase } from '../../../test/auth-database.js';
import { createApp } from '../../app.js';
import { errorHandler } from '../errors/error-handler.js';
import { authenticate, requireRole } from './auth-middleware.js';

const { config, db } = useAuthDatabase();

function adminRequest(token?: string) {
  const app = express();
  app.get(
    '/admin',
    authenticate(config.JWT_SECRET),
    requireRole('ADMIN'),
    (req, res) => {
      res.json(req.user);
    },
  );
  app.use(errorHandler);

  const response = request(app).get('/admin');
  return token ? response.set('Authorization', `Bearer ${token}`) : response;
}

async function tokenFor(role: UserRole) {
  const email = `${role.toLowerCase()}@example.test`;
  const password = 'correct horse battery staple';
  const user = await db.user.create({
    data: { email, passwordHash: await bcrypt.hash(password, 10), role },
  });
  const response = await request(createApp(config, db))
    .post('/api/auth/login')
    .send({ email, password });

  expect(response.status).toBe(200);
  return { user, token: response.body.token as string };
}

test('returns 401 without a bearer token', async () => {
  const response = await adminRequest();

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('UNAUTHORIZED');
});

test('returns 401 for a token signed with the wrong key', async () => {
  const token = jwt.sign({ role: 'ADMIN' }, 'different-test-key', {
    subject: '1',
    expiresIn: 3600,
  });
  const response = await adminRequest(token);

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('UNAUTHORIZED');
});

test('returns 401 for an expired token', async () => {
  const token = jwt.sign({ role: 'ADMIN' }, config.JWT_SECRET, {
    subject: '1',
    expiresIn: -1,
  });
  const response = await adminRequest(token);

  expect(response.status).toBe(401);
  expect(response.body.error.code).toBe('UNAUTHORIZED');
});

test('returns 403 for a valid USER token on an admin route', async () => {
  const { token } = await tokenFor('USER');
  const response = await adminRequest(token);

  expect(response.status).toBe(403);
  expect(response.body.error.code).toBe('FORBIDDEN');
});

test('allows an ADMIN and attaches the verified user to the request', async () => {
  const { user, token } = await tokenFor('ADMIN');
  const response = await adminRequest(token);

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ id: user.id, role: 'ADMIN' });
});
