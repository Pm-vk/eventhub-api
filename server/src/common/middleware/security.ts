import cors from 'cors';
import { Router } from 'express';
import helmet from 'helmet';

export function securityMiddleware(origins: readonly string[] = []) {
  const router = Router();
  const allowed = new Set(origins);

  router.use(helmet());
  router.use((_request, response, next) => {
    response.vary('Origin');
    next();
  });
  router.use(
    cors({
      exposedHeaders: ['X-Request-Id'],
      origin: (origin, callback) =>
        callback(null, origin !== undefined && allowed.has(origin)),
    }),
  );

  return router;
}
