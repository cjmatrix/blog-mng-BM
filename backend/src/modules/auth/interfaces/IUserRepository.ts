import type { UserRole } from '../dtos/registerUser.dto';

export interface UserEntity {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthUserEntity extends UserEntity {
  passwordHash: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
  isVerified?: boolean;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserEntity | null>;
  findByEmailForAuth(email: string): Promise<AuthUserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
  create(data: CreateUserInput): Promise<UserEntity>;
}
