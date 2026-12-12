import { apiRequest } from './http';
import type { Role } from './session';

export type Credentials = { email: string; password: string };
type RegisteredUser = { id: number; email: string; role: Role };

export function register(body: Credentials) {
  return apiRequest<RegisteredUser>('/api/auth/register', {
    method: 'POST',
    body,
    auth: false,
  });
}

export function login(body: Credentials) {
  return apiRequest<{ token: string }>('/api/auth/login', {
    method: 'POST',
    body,
    auth: false,
  });
}
