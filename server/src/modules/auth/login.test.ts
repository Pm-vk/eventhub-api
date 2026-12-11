import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { expect, test } from 'vitest';
import { useAuthDatabase } from '../../../test/auth-database.js';
import { createApp } from '../../app.js';

const { config, db } = useAuthDatabase();
const credentials = {
  email: 'login@example.test',
  password: 'correct horse battery staple',
};

function login(email: string, password: string) {
  return request(createApp(config, db))
    .post('/api/auth/login')
    .send({ email, password });
}

async function createUser() {
  return db.user.create({
    data: {
      email: credentials.email,
      passwordHash: await bcrypt.hash(credentials.password, 10),
      role: 'USER',
    },
  });
}

test('returns a signed JWT with user id, role, and configured expiry', async () => {
  const user = await createUser();

  const response = await login(credentials.email, credentials.password);

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ token: expect.any(String) });
  const claims = jwt.verify(response.body.token, config.JWT_SECRET, {
    algorithms: ['HS256'],
  });
  expect(claims).toMatchObject({ sub: String(user.id), role: 'USER' });
  if (typeof claims === 'string') throw new Error('Expected object JWT claims');
  expect(Number(claims.exp) - Number(claims.iat)).toBe(config.JWT_EXPIRES_IN);
});

test('returns the same 401 for a wrong password and an unknown email', async () => {
  await createUser();

  const wrongPassword = await login(credentials.email, 'wrong password');
  const unknownEmail = await login(
    'missing@example.test',
    credentials.password,
  );

  expect(wrongPassword.status).toBe(401);
  expect(unknownEmail.status).toBe(401);
  expect(wrongPassword.body).toEqual({
    error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' },
  });
  expect(unknownEmail.body).toEqual(wrongPassword.body);
});
