import IORedis, { type RedisOptions } from 'ioredis';
import { env } from './env';

export function createRedisConnection(): IORedis {
  const options: RedisOptions = {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };

  if (env.REDIS_URL) {
    return new IORedis(env.REDIS_URL, options);
  }

  return new IORedis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    ...options,
  });
}
