import type { Model } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import type { IUserDocument } from '../../src/modules/auth/models/user.model';
import { UserRepository } from '../../src/modules/auth/repositories/user.repository';

describe('UserRepository', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const mockDoc = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: 'hashed-secret',
    role: 'user',
    isVerified: true,
    createdAt: now,
    updatedAt: now,
  };

  it('findByEmail normalizes email and maps document to UserEntity without passwordHash', async () => {
    const exec = vi.fn().mockResolvedValue(mockDoc);
    const findOne = vi.fn().mockReturnValue({ exec });
    const mockModel = { findOne } as unknown as Model<IUserDocument>;

    const repository = new UserRepository(mockModel);
    const result = await repository.findByEmail('  Alice@Example.COM ');

    expect(findOne).toHaveBeenCalledWith({ email: 'alice@example.com' });
    expect(result).toEqual({
      id: '507f1f77bcf86cd799439011',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('findByEmail returns null when user is not found', async () => {
    const exec = vi.fn().mockResolvedValue(null);
    const findOne = vi.fn().mockReturnValue({ exec });
    const mockModel = { findOne } as unknown as Model<IUserDocument>;

    const repository = new UserRepository(mockModel);
    const result = await repository.findByEmail('missing@example.com');

    expect(result).toBeNull();
  });

  it('create persists normalized email with default role and isVerified flag', async () => {
    const create = vi.fn().mockResolvedValue(mockDoc);
    const mockModel = { create } as unknown as Model<IUserDocument>;

    const repository = new UserRepository(mockModel);
    const result = await repository.create({
      name: 'Alice',
      email: 'Alice@Example.com',
      passwordHash: 'hashed-secret',
      isVerified: true,
    });

    expect(create).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: 'hashed-secret',
      role: 'user',
      isVerified: true,
    });
    expect(result.id).toBe('507f1f77bcf86cd799439011');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('findByEmailForAuth selects passwordHash for login verification', async () => {
    const exec = vi.fn().mockResolvedValue(mockDoc);
    const select = vi.fn().mockReturnValue({ exec });
    const findOne = vi.fn().mockReturnValue({ select });
    const mockModel = { findOne } as unknown as Model<IUserDocument>;

    const repository = new UserRepository(mockModel);
    const result = await repository.findByEmailForAuth('  Alice@Example.COM ');

    expect(findOne).toHaveBeenCalledWith({ email: 'alice@example.com' });
    expect(select).toHaveBeenCalledWith('+passwordHash');
    expect(result?.passwordHash).toBe('hashed-secret');
  });
});
