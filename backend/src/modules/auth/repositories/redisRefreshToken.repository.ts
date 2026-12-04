import IORedis from 'ioredis';
import {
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
  ): Promise<void> {
    const sessionKey = this.buildSessionKey(session.userId, session.sessionId);
    const userSessionsKey = this.buildUserSessionsKey(session.userId);

    await this.redis
      .multi()
      .set(sessionKey, JSON.stringify(session), 'EX', ttlSeconds)
      .sadd(userSessionsKey, session.sessionId)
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
      .srem(userSessionsKey, sessionId)
      .exec();
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    const userSessionsKey = this.buildUserSessionsKey(userId);
    const sessionIds = await this.redis.smembers(userSessionsKey);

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
