import bcrypt from 'bcryptjs';
import { env } from '../../../config/env';
import type { IPasswordHasher } from '../interfaces/IPasswordHasher';

export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly saltRounds: number = env.BCRYPT_SALT_ROUNDS) {}

  async hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.saltRounds);
  }

  async compare(plainText: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plainText, hashed);
  }
}
