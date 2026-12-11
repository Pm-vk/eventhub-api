import { json, Router } from 'express';
import { login, register } from './auth-controller.js';
import type { AuthService } from './auth-service.js';

export function authRoutes(service: AuthService) {
  const router = Router();
  const parseBody = json();
  router.post('/register', parseBody, register(service));
  router.post('/login', parseBody, login(service));
  return router;
}
