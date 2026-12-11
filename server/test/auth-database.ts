import { randomBytes } from 'node:crypto';
import process from 'node:process';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeEach } from 'vitest';

export function useAuthDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'Set TEST_DATABASE_URL or copy .env.test.example to .env.test.',
    );
  }

  const db = new PrismaClient({ datasourceUrl: url });
  const config = {
    PORT: 3000,
    DATABASE_URL: url,
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_EXPIRES_IN: 3600,
  };
  const truncate = () =>
    db.$executeRaw`TRUNCATE TABLE bookings, events, users RESTART IDENTITY`;

  beforeEach(async () => {
    await truncate();
  });

  afterAll(async () => {
    try {
      await truncate();
    } finally {
      await db.$disconnect();
    }
  });

  return { db, config };
}
