import { Router } from 'express';
import { login, register } from './auth-controller.js';
import type { AuthService } from './auth-service.js';

export function authRoutes(service: AuthService) {
  const router = Router();
  router.post('/register', register(service));
  router.post('/login', login(service));
  return router;
}
