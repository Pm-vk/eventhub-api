import bcrypt from 'bcrypt';
import request from 'supertest';
import { expect, test } from 'vitest';
import { useAuthDatabase } from '../../../test/auth-database.js';
import { createApp } from '../../app.js';

const { config, db } = useAuthDatabase();
const register = (body: object) =>
  request(createApp(config, db)).post('/api/auth/register').send(body);

const credentials = {
  email: 'buyer@example.test',
  password: 'correct horse battery staple',
};

test('registers a USER and only returns public fields', async () => {
  const response = await register({ ...credentials, role: 'ADMIN' });

  expect(response.status).toBe(201);
  const savedUser = await db.user.findUniqueOrThrow({
    where: { email: credentials.email },
  });
  expect(savedUser.role).toBe('USER');
  expect(response.body).toEqual({
    id: savedUser.id,
    email: savedUser.email,
    role: 'USER',
  });
  expect(bcrypt.getRounds(savedUser.passwordHash)).toBeGreaterThanOrEqual(10);
  expect(
    await bcrypt.compare(credentials.password, savedUser.passwordHash),
  ).toBe(true);
});

test('returns 409 for duplicate emails', async () => {
  expect((await register(credentials)).status).toBe(201);

  const response = await register({
    ...credentials,
    email: ' BUYER@example.test ',
  });
  expect(response.status).toBe(409);
  expect(response.body).toEqual({
    error: { code: 'CONFLICT', message: expect.any(String) },
  });
});

test.each([
  { email: 'bad-address', password: 'valid password' },
  { email: 'buyer@example.test', password: 'short' },
  { email: 'buyer@example.test', password: 'é'.repeat(37) },
])('returns 400 for invalid registration input', async (input) => {
  const response = await register(input);
  expect(response.status).toBe(400);
  expect(response.body).toEqual({
    error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
  });
});
