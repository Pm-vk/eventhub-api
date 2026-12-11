import type { RequestHandler } from 'express';
import { ValidationError } from '../../common/errors/domain-errors.js';
import { loginInput, registerInput } from './auth-input.js';
import type { AuthService } from './auth-service.js';

export function register(service: AuthService): RequestHandler {
  return async (request, response) => {
    const input = registerInput.safeParse(request.body);
    if (!input.success)
      throw new ValidationError(input.error.issues[0].message);

    const user = await service.register(input.data.email, input.data.password);
    response.status(201).json(user);
  };
}

export function login(service: AuthService): RequestHandler {
  return async (request, response) => {
    const input = loginInput.safeParse(request.body);
    if (!input.success)
      throw new ValidationError(input.error.issues[0].message);

    const token = await service.login(input.data.email, input.data.password);
    response.json({ token });
  };
}
