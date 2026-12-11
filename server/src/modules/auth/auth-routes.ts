import { Router } from 'express';
import { register } from './auth-controller.js';
import type { AuthService } from './auth-service.js';

export function authRoutes(service: AuthService) {
  const router = Router();
  router.post('/register', register(service));
  return router;
}
