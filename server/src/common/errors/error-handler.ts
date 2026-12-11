import type { ErrorRequestHandler } from 'express';
import { DomainError, ValidationError } from './domain-errors.js';

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (
    error instanceof SyntaxError &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    error = new ValidationError('Invalid JSON');
  }

  if (error instanceof DomainError) {
    response
      .status(error.status)
      .json({ error: { code: error.code, message: error.message } });
    return;
  }

  if (
    error instanceof Error &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    response
      .status(413)
      .json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body is too large',
        },
      });
    return;
  }

  response
    .status(500)
    .json({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
};
