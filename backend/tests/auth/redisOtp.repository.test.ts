import type IORedis from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import type { PendingRegistration } from '../../src/modules/auth/interfaces/IOtpRepository';
import { RedisOtpRepository } from '../../src/modules/auth/repositories/redisOtp.repository';

describe('RedisOtpRepository', () => {
  const samplePending: PendingRegistration = {
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: 'hashed-pw',
    otpHash: 'hashed-otp',
    attempts: 0,
    lastSentAt: 1700000000000,
  };

  it('savePendingRegistration stores JSON in Redis with EX TTL', async () => {
    const set = vi.fn().mockResolvedValue('OK');
    const mockRedis = { set } as unknown as IORedis;

    const repo = new RedisOtpRepository(mockRedis);
    await repo.savePendingRegistration(samplePending, 600);

    expect(set).toHaveBeenCalledWith(
      'auth:register-otp:alice@example.com',
      JSON.stringify(samplePending),
      'EX',
      600,
    );
  });

  it('getPendingRegistration normalizes email and returns parsed object', async () => {
    const get = vi.fn().mockResolvedValue(JSON.stringify(samplePending));
    const mockRedis = { get } as unknown as IORedis;

    const repo = new RedisOtpRepository(mockRedis);
    const result = await repo.getPendingRegistration('  ALICE@Example.com ');

    expect(get).toHaveBeenCalledWith('auth:register-otp:alice@example.com');
    expect(result).toEqual(samplePending);
  });

  it('updatePendingRegistration preserves remaining TTL when key exists', async () => {
    const ttl = vi.fn().mockResolvedValue(420);
    const set = vi.fn().mockResolvedValue('OK');
    const mockRedis = { ttl, set } as unknown as IORedis;

    const repo = new RedisOtpRepository(mockRedis);
    await repo.updatePendingRegistration({ ...samplePending, attempts: 2 });

    expect(ttl).toHaveBeenCalledWith('auth:register-otp:alice@example.com');
    expect(set).toHaveBeenCalledWith(
      'auth:register-otp:alice@example.com',
      JSON.stringify({ ...samplePending, attempts: 2 }),
      'EX',
      420,
    );
  });

  it('deletePendingRegistration deletes key from Redis', async () => {
    const del = vi.fn().mockResolvedValue(1);
    const mockRedis = { del } as unknown as IORedis;

    const repo = new RedisOtpRepository(mockRedis);
    await repo.deletePendingRegistration('Alice@Example.com');

    expect(del).toHaveBeenCalledWith('auth:register-otp:alice@example.com');
  });
});
