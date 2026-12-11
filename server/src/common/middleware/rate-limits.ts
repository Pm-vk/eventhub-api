import { MemoryStore, rateLimit, type Store } from 'express-rate-limit';
import { rateLimitDefaults, type AppConfig } from '../config/env.js';
import { RateLimitError } from '../errors/domain-errors.js';

export function createRateLimits(config: AppConfig) {
  const windowMs = config.RATE_LIMIT_WINDOW_MS ?? rateLimitDefaults.windowMs;

  function limiter(limit: number, identifier: string) {
    // Use an in-memory Store for one instance and a Redis-backed Store across instances.
    const store: Store = new MemoryStore();
    return rateLimit({
      windowMs,
      limit,
      identifier,
      store,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_request, _response, next) => next(new RateLimitError()),
    });
  }

  return {
    global: limiter(
      config.GLOBAL_RATE_LIMIT_MAX ?? rateLimitDefaults.globalMax,
      'global',
    ),
    auth: limiter(
      config.AUTH_RATE_LIMIT_MAX ?? rateLimitDefaults.authMax,
      'auth',
    ),
  };
}
