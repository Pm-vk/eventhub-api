import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import process from 'node:process';

export default function migrateTestDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return;

  const require = createRequire(import.meta.url);
  execFileSync(
    process.execPath,
    [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
    {
      env: { ...process.env, DATABASE_URL: url },
      stdio: 'inherit',
    },
  );
}
