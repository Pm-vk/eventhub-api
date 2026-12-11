import { PrismaClient } from '@prisma/client';
import { afterAll } from 'vitest';

export function useHttpFixture() {
  const DATABASE_URL =
    'postgresql://unused:unused@127.0.0.1:1/unused?connect_timeout=1';
  const db = new PrismaClient({ datasourceUrl: DATABASE_URL });
  const config = {
    PORT: 3000,
    DATABASE_URL,
    JWT_SECRET: 'http-test-key'.repeat(4),
    JWT_EXPIRES_IN: 3600,
  };

  afterAll(() => db.$disconnect());
  return { config, db };
}
