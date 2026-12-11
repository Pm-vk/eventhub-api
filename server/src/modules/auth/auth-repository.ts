import { Prisma, type PrismaClient, type User } from '@prisma/client';
import { ConflictError } from '../../common/errors/domain-errors.js';

export type PublicUser = Pick<User, 'id' | 'email' | 'role'>;

export interface AuthRepository {
  findByEmail(
    email: string,
  ): Promise<(PublicUser & Pick<User, 'passwordHash'>) | null>;
  createUser(email: string, passwordHash: string): Promise<PublicUser>;
}

export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly db: PrismaClient) {}

  findByEmail(email: string) {
    return this.db.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, passwordHash: true },
    });
  }

  async createUser(email: string, passwordHash: string): Promise<PublicUser> {
    try {
      return await this.db.user.create({
        data: { email, passwordHash, role: 'USER' },
        select: { id: true, email: true, role: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes('email')
      ) {
        throw new ConflictError('Email is already registered');
      }

      throw error;
    }
  }
}
