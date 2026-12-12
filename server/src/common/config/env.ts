import { existsSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const databaseUrlSchema = z.url({
  protocol: /^postgres(?:ql)?$/,
  hostname: /./,
});

const durationUnits = { s: 1, m: 60, h: 3600, d: 86400 } as const;
const expiryInSeconds = z
  .string()
  .regex(/^[1-9]\d*[smhd]?$/, 'Use positive seconds or a duration such as 1h')
  .transform((duration) => {
    const unit = duration.at(-1) as keyof typeof durationUnits;
    const multiplier = durationUnits[unit];
    return multiplier
      ? Number(duration.slice(0, -1)) * multiplier
      : Number(duration);
  })
  .pipe(z.number().int().positive());

const httpOrigin = z
  .url({ protocol: /^https?$/ })
  .pipe(
    z
      .string()
      .refine(
        (value) => new URL(value).origin === value,
        'Expected an HTTP origin without a path',
      ),
  );

const corsOrigins = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .pipe(z.array(httpOrigin))
  .optional();

export const rateLimitDefaults = {
  windowMs: 900_000,
  authMax: 10,
  globalMax: 300,
};
const rateLimitSetting = z.coerce
  .number()
  .int()
  .min(1)
  .max(2_147_483_647)
  .optional();

const envSchema = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535),
    DATABASE_URL: databaseUrlSchema,
    JWT_SECRET: z.string().trim().min(32),
    JWT_EXPIRES_IN: expiryInSeconds,
    CORS_ORIGINS: corsOrigins,
    TRUST_PROXY: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.int32().nonnegative())
      .optional(),
    RATE_LIMIT_WINDOW_MS: rateLimitSetting,
    AUTH_RATE_LIMIT_MAX: rateLimitSetting,
    GLOBAL_RATE_LIMIT_MAX: rateLimitSetting,
  })
  .refine(
    (env) =>
      (env.GLOBAL_RATE_LIMIT_MAX ?? rateLimitDefaults.globalMax) >
      (env.AUTH_RATE_LIMIT_MAX ?? rateLimitDefaults.authMax),
    {
      path: ['GLOBAL_RATE_LIMIT_MAX'],
      message: 'Must exceed the auth rate limit',
    },
  );

export type AppConfig = z.output<typeof envSchema>;

export function loadEnvironment() {
  const path = fileURLToPath(new URL('../../../../.env', import.meta.url));
  if (existsSync(path)) process.loadEnvFile(path);
}

export function loadConfig() {
  loadEnvironment();
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const keys = result.error.issues
      .map(({ path }) => path.join('.'))
      .join(', ');
    throw new Error(`Invalid environment configuration: ${keys}`);
  }

  return result.data;
}
