import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/common/errors/AppError';
import { HTTP_STATUS } from '../../src/constants/httpStatus';
import { AUTH_MESSAGES } from '../../src/constants/messages';
import { IPasswordHasher } from '../../src/modules/auth/interfaces/IPasswordHasher';
import {
  IUserRepository,
  UserEntity,
} from '../../src/modules/auth/interfaces/IUserRepository';
import { AuthService } from '../../src/modules/auth/services/auth.service';

describe('AuthService.registerUser', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  function makeDeps(existingUser: UserEntity | null = null) {
    const userRepository: IUserRepository = {
      findByEmail: vi.fn().mockResolvedValue(existingUser),
      findById: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (input) => ({
        id: 'user-123',
        name: input.name,
        email: input.email,
        role: input.role ?? 'user',
        createdAt: now,
        updatedAt: now,
      })),
    };

    const passwordHasher: IPasswordHasher = {
      hash: vi.fn().mockResolvedValue('$2b$12$hashedpassword'),
      compare: vi.fn().mockResolvedValue(true),
    };

    const service = new AuthService(userRepository, passwordHasher);
    return { service, userRepository, passwordHasher };
  }

  it('registers a new user, hashes password, and returns UserResponseDto', async () => {
    const { service, userRepository, passwordHasher } = makeDeps(null);

    const result = await service.registerUser({
      name: '  Alice Smith  ',
      email: '  Alice@Example.com ',
      password: 'Password123',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith('alice@example.com');
    expect(passwordHasher.hash).toHaveBeenCalledWith('Password123');
    expect(userRepository.create).toHaveBeenCalledWith({
      name: 'Alice Smith',
      email: 'alice@example.com',
      passwordHash: '$2b$12$hashedpassword',
    });
    expect(result).toEqual({
      id: 'user-123',
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'user',
      createdAt: now,
      updatedAt: now,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('throws AppError (409) when email is already registered', async () => {
    const existing: UserEntity = {
      id: 'existing-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      createdAt: now,
      updatedAt: now,
    };
    const { service, userRepository, passwordHasher } = makeDeps(existing);

    await expect(
      service.registerUser({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123',
      }),
    ).rejects.toMatchObject({
      name: 'AppError',
      statusCode: HTTP_STATUS.CONFLICT,
      message: AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
    } satisfies Partial<AppError>);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.create).not.toHaveBeenCalled();
  });
});
