import type IORedis from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import type { RefreshSessionRecord } from '../../src/modules/auth/interfaces/IRefreshTokenRepository';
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

  function makeMultiMock() {
    const exec = vi.fn().mockResolvedValue([]);
    const chain = {
      del: vi.fn().mockReturnThis(),
      zrem: vi.fn().mockReturnThis(),
      srem: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      zadd: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec,
    };
    const multi = vi.fn().mockReturnValue(chain);
    return { multi, chain, exec };
  }

  it('saveSession stores session JSON and adds sessionId to sorted set', async () => {
    const { multi, chain, exec } = makeMultiMock();
    const zrange = vi.fn().mockResolvedValue([]);
    const mockRedis = { zrange, multi } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.saveSession(sampleSession, 604800, 5);

    expect(zrange).toHaveBeenCalledWith('auth:user-sessions:user-1', 0, -1);
    expect(chain.set).toHaveBeenCalledWith(
      'auth:refresh:user-1:device-1',
      JSON.stringify(sampleSession),
      'EX',
      604800,
    );
    expect(chain.zadd).toHaveBeenCalledWith(
      'auth:user-sessions:user-1',
      1700000000000,
      'device-1',
    );
    expect(chain.expire).toHaveBeenCalledWith(
      'auth:user-sessions:user-1',
      604800,
    );
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it('saveSession prunes stale sessions and evicts oldest live session when maxSessions is reached', async () => {
    const { multi, chain, exec } = makeMultiMock();
    const zrange = vi
      .fn()
      .mockResolvedValue(['expired-1', 'device-1', 'device-2']);
    const mget = vi.fn().mockResolvedValue([null, '{"live":1}', '{"live":2}']);
    const mockRedis = { zrange, mget, multi } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.saveSession(
      { ...sampleSession, sessionId: 'device-3' },
      604800,
      2,
    );

    expect(mget).toHaveBeenCalledWith(
      'auth:refresh:user-1:expired-1',
      'auth:refresh:user-1:device-1',
      'auth:refresh:user-1:device-2',
    );
    expect(chain.del).toHaveBeenCalledWith('auth:refresh:user-1:device-1');
    expect(chain.zrem).toHaveBeenCalledWith(
      'auth:user-sessions:user-1',
      'expired-1',
      'device-1',
    );
    expect(chain.set).toHaveBeenCalledWith(
      'auth:refresh:user-1:device-3',
      expect.any(String),
      'EX',
      604800,
    );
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

  it('deleteSession removes only the specified device session from sorted set', async () => {
    const { multi, chain, exec } = makeMultiMock();
    const mockRedis = { multi } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.deleteSession('user-1', 'device-1');

    expect(chain.del).toHaveBeenCalledWith('auth:refresh:user-1:device-1');
    expect(chain.zrem).toHaveBeenCalledWith(
      'auth:user-sessions:user-1',
      'device-1',
    );
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it('deleteAllUserSessions deletes all active device sessions for the user', async () => {
    const zrange = vi.fn().mockResolvedValue(['device-1', 'device-2']);
    const del = vi.fn().mockResolvedValue(3);
    const mockRedis = { zrange, del } as unknown as IORedis;

    const repo = new RedisRefreshTokenRepository(mockRedis);
    await repo.deleteAllUserSessions('user-1');

    expect(zrange).toHaveBeenCalledWith('auth:user-sessions:user-1', 0, -1);
    expect(del).toHaveBeenCalledWith(
      'auth:refresh:user-1:device-1',
      'auth:refresh:user-1:device-2',
      'auth:user-sessions:user-1',
    );
  });
});
