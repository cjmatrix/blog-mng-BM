import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { COMMON_MESSAGES } from '../../constants/messages';

export interface RateLimiterOptions {
  windowMs: number;
  limit: number;
  message?: string;
}

export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message: options.message ?? COMMON_MESSAGES.RATE_LIMIT_EXCEEDED,
      });
    },
  });
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export function createGlobalApiLimiter(): RequestHandler {
  return createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 200,
  });
}

export function createAuthStrictLimiter(): RequestHandler {
  return createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 15,
  });
}

export function createAuthRefreshLimiter(): RequestHandler {
  return createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 30,
  });
}

export function createUploadSignatureLimiter(): RequestHandler {
  return createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 30,
  });
}
