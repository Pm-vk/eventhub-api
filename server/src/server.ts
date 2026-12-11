import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';
import { loadConfig } from './common/config/env.js';

const config = loadConfig();
const db = new PrismaClient({ datasourceUrl: config.DATABASE_URL });

createApp(config, db).listen(config.PORT);
