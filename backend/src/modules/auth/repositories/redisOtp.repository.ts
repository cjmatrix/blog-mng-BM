import type IORedis from 'ioredis';
import type {
  IOtpRepository,
  PendingRegistration,
} from '../interfaces/IOtpRepository';

const OTP_KEY_PREFIX = 'auth:register-otp:';

export class RedisOtpRepository implements IOtpRepository {
  constructor(private readonly redis: IORedis) {}

  private buildKey(email: string): string {
    return `${OTP_KEY_PREFIX}${email.trim().toLowerCase()}`;
  }

  async savePendingRegistration(
    data: PendingRegistration,
    ttlSeconds: number,
  ): Promise<void> {
    const key = this.buildKey(data.email);
    await this.redis.set(key, JSON.stringify(data), 'EX', ttlSeconds);
  }

  async getPendingRegistration(
    email: string,
  ): Promise<PendingRegistration | null> {
    const raw = await this.redis.get(this.buildKey(email));
    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as PendingRegistration;
  }

  async updatePendingRegistration(data: PendingRegistration): Promise<void> {
    const key = this.buildKey(data.email);
    const remainingTtl = await this.redis.ttl(key);
    if (remainingTtl > 0) {
      await this.redis.set(key, JSON.stringify(data), 'EX', remainingTtl);
    }
  }

  async deletePendingRegistration(email: string): Promise<void> {
    await this.redis.del(this.buildKey(email));
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}
