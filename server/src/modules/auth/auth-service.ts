import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { AppConfig } from '../../common/config/env.js';
import { UnauthorizedError } from '../../common/errors/domain-errors.js';
import type { AuthRepository } from './auth-repository.js';

export const BCRYPT_COST = 10;

// A cost-10 comparison also runs for unknown accounts.
const DUMMY_PASSWORD_HASH =
  '$2b$10$RXeUi13o1bn1DvDFQ7PcSeHChuRcxUVotlT/TFi4c/rItxF/WNvoy';

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly config: Pick<AppConfig, 'JWT_SECRET' | 'JWT_EXPIRES_IN'>,
  ) {}

  async register(email: string, password: string) {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    return this.repository.createUser(email, passwordHash);
  }

  async login(email: string, password: string) {
    const user = await this.repository.findByEmail(email);
    const passwordMatches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return jwt.sign({ role: user.role }, this.config.JWT_SECRET, {
      algorithm: 'HS256',
      subject: String(user.id),
      expiresIn: this.config.JWT_EXPIRES_IN,
    });
  }
}
