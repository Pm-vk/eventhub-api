import process from 'node:process';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { loadConfig } from './common/config/env.js';

const config = loadConfig();
const db = new PrismaClient({ datasourceUrl: config.DATABASE_URL });
const server = createApp(config, db).listen(config.PORT);

let closing = false;

function shutdown() {
  if (closing) return;
  closing = true;

  server.close((error) => {
    if (error) process.exitCode = 1;

    // Active HTTP handlers can still use Prisma until the server has drained.
    void db.$disconnect().catch(() => {
      process.exitCode = 1;
    });
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
