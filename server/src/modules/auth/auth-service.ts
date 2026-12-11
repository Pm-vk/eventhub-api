import bcrypt from 'bcrypt';
import type { AuthRepository } from './auth-repository.js';

export const BCRYPT_COST = 10;

export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  async register(email: string, password: string) {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    return this.repository.createUser(email, passwordHash);
  }
}
