import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import process from 'node:process';
import type { Request } from 'express';
import { pino, type DestinationStream } from 'pino';
import { pinoHttp } from 'pino-http';

export function requestLogger(destination?: DestinationStream) {
  const logger = pino(
    {
      level:
        process.env.NODE_ENV === 'test' && !destination ? 'silent' : 'info',
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
        ],
        remove: true,
      },
    },
    destination,
  );

  return pinoHttp({
    logger,
    genReqId: (_request, response) => {
      const id = randomUUID();
      response.setHeader('X-Request-Id', id);
      return id;
    },
    wrapSerializers: false,
    serializers: {
      req: (request: Request) => ({
        id: request.id,
        method: request.method,
        ip: request.ip,
        path: request.url?.split('?', 1)[0],
      }),
      res: (response: ServerResponse) => ({ statusCode: response.statusCode }),
      err: () => undefined,
    },
  });
}
