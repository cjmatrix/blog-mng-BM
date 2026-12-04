import IORedis from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import { RefreshSessionRecord } from '../../src/modules/auth/interfaces/IRefreshTokenRepository';
import { RedisRefreshTokenRepository } from '../../src/modules/auth/repositories/redisRefreshToken.repository';

describe('RedisRefreshTokenRepository', () => {
  const sampleSession: RefreshSessionRecord = {
    userId: 'user-1',
    sessionId: 'device-1',
    jti: 'jti-1',
    tokenHash: 'hash-1',
    userAgent: 'Mozilla/5.0',
    ipAddress: '127.0.0.1',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  it('saveSession stores session JSON and adds sessionId to user-sessions set', async () => {
    const exec = vi.fn().mockResolvedValue([]);
    const expire = vi.fn().mockReturnValue({ exec });
    const sadd = vi.fn().mockReturnValue({ expire });
    const set = vi.fn().mockReturnValue({ sadd });
    const multi = vi.fn().mockReturnValue({ set });
    const mockRedis = { multi } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.saveSession(sampleSession, 604800);

    expect(set).toHaveBeenCalledWith(
      'auth:refresh:user-1:device-1',
      JSON.stringify(sampleSession),
      'EX',
      604800,
    );
    expect(sadd).toHaveBeenCalledWith('auth:user-sessions:user-1', 'device-1');
    expect(expire).toHaveBeenCalledWith('auth:user-sessions:user-1', 604800);
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it('findSession returns parsed session record when present', async () => {
    const get = vi.fn().mockResolvedValue(JSON.stringify(sampleSession));
    const mockRedis = { get } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    const result = await repo.findSession('user-1', 'device-1');

    expect(get).toHaveBeenCalledWith('auth:refresh:user-1:device-1');
    expect(result).toEqual(sampleSession);
  });

  it('deleteSession removes only the specified device session', async () => {
    const exec = vi.fn().mockResolvedValue([]);
    const srem = vi.fn().mockReturnValue({ exec });
    const del = vi.fn().mockReturnValue({ srem });
    const multi = vi.fn().mockReturnValue({ del });
    const mockRedis = { multi } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.deleteSession('user-1', 'device-1');

    expect(del).toHaveBeenCalledWith('auth:refresh:user-1:device-1');
    expect(srem).toHaveBeenCalledWith('auth:user-sessions:user-1', 'device-1');
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it('deleteAllUserSessions deletes all active device sessions for the user', async () => {
    const smembers = vi.fn().mockResolvedValue(['device-1', 'device-2']);
    const del = vi.fn().mockResolvedValue(3);
    const mockRedis = { smembers, del } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.deleteAllUserSessions('user-1');

    expect(smembers).toHaveBeenCalledWith('auth:user-sessions:user-1');
    expect(del).toHaveBeenCalledWith(
      'auth:refresh:user-1:device-1',
      'auth:refresh:user-1:device-2',
      'auth:user-sessions:user-1',
    );
  });
});
