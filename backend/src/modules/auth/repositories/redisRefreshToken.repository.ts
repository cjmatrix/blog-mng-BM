import type IORedis from 'ioredis';
import { env } from '../../../config/env';
import type {
  IRefreshTokenRepository,
  RefreshSessionRecord,
} from '../interfaces/IRefreshTokenRepository';

const SESSION_KEY_PREFIX = 'auth:refresh:';
const USER_SESSIONS_KEY_PREFIX = 'auth:user-sessions:';

export class RedisRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly redis: IORedis) {}

  private buildSessionKey(userId: string, sessionId: string): string {
    return `${SESSION_KEY_PREFIX}${userId}:${sessionId}`;
  }

  private buildUserSessionsKey(userId: string): string {
    return `${USER_SESSIONS_KEY_PREFIX}${userId}`;
  }

  async saveSession(
    session: RefreshSessionRecord,
    ttlSeconds: number,
    maxSessions: number = env.MAX_ACTIVE_SESSIONS,
  ): Promise<void> {
    const sessionKey = this.buildSessionKey(session.userId, session.sessionId);
    const userSessionsKey = this.buildUserSessionsKey(session.userId);

    const existingIds = await this.redis.zrange(userSessionsKey, 0, -1);
    const staleIds: string[] = [];
    const otherLiveIds: string[] = [];

    if (existingIds.length > 0) {
      const existingKeys = existingIds.map((id) =>
        this.buildSessionKey(session.userId, id),
      );
      const values = await this.redis.mget(...existingKeys);

      for (let i = 0; i < existingIds.length; i += 1) {
        const id = existingIds[i];
        if (values[i] === null) {
          staleIds.push(id);
        } else if (id !== session.sessionId) {
          otherLiveIds.push(id);
        }
      }
    }

    const evictIds =
      otherLiveIds.length >= maxSessions
        ? otherLiveIds.slice(0, otherLiveIds.length - maxSessions + 1)
        : [];

    const tx = this.redis.multi();

    if (evictIds.length > 0) {
      const evictKeys = evictIds.map((id) =>
        this.buildSessionKey(session.userId, id),
      );
      tx.del(...evictKeys);
    }

    const membersToRemove = [...staleIds, ...evictIds];
    if (membersToRemove.length > 0) {
      tx.zrem(userSessionsKey, ...membersToRemove);
    }

    await tx
      .set(sessionKey, JSON.stringify(session), 'EX', ttlSeconds)
      .zadd(userSessionsKey, session.updatedAt, session.sessionId)
      .expire(userSessionsKey, ttlSeconds)
      .exec();
  }

  async findSession(
    userId: string,
    sessionId: string,
  ): Promise<RefreshSessionRecord | null> {
    const raw = await this.redis.get(this.buildSessionKey(userId, sessionId));
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as RefreshSessionRecord;
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const sessionKey = this.buildSessionKey(userId, sessionId);
    const userSessionsKey = this.buildUserSessionsKey(userId);

    await this.redis
      .multi()
      .del(sessionKey)
      .zrem(userSessionsKey, sessionId)
      .exec();
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    const userSessionsKey = this.buildUserSessionsKey(userId);
    const sessionIds = await this.redis.zrange(userSessionsKey, 0, -1);

    if (sessionIds.length > 0) {
      const sessionKeys = sessionIds.map((sessionId) =>
        this.buildSessionKey(userId, sessionId),
      );
      await this.redis.del(...sessionKeys, userSessionsKey);
      return;
    }

    await this.redis.del(userSessionsKey);
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}
