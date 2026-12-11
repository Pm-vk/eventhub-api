import process from 'node:process';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import {
  databaseUrlSchema,
  loadEnvironment,
} from '../src/common/config/env.js';
import { emailInput, passwordInput } from '../src/modules/auth/auth-input.js';
import { BCRYPT_COST } from '../src/modules/auth/auth-service.js';

loadEnvironment();

const seedConfig = z
  .object({
    DATABASE_URL: databaseUrlSchema,
    ADMIN_EMAIL: emailInput,
    ADMIN_PASSWORD: passwordInput,
  })
  .safeParse(process.env);

if (!seedConfig.success) {
  const keys = seedConfig.error.issues
    .map(({ path }) => path.join('.'))
    .join(', ');
  throw new Error(`Invalid admin seed configuration: ${keys}`);
}

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = seedConfig.data;
const db = new PrismaClient({ datasourceUrl: DATABASE_URL });

try {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_COST);
  const user = await db.user.upsert({
    where: { email: ADMIN_EMAIL },
    create: { email: ADMIN_EMAIL, passwordHash, role: 'ADMIN' },
    update: {},
    select: { role: true },
  });

  if (user.role !== 'ADMIN') {
    throw new Error(
      'The configured admin email belongs to an existing non-admin user',
    );
  }
} finally {
  await db.$disconnect();
}
