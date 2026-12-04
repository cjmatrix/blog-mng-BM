import jwt from 'jsonwebtoken';
import { AppError } from '../../../common/errors/AppError';
import { env } from '../../../config/env';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { AUTH_MESSAGES } from '../../../constants/messages';
import type {
  AccessTokenPayload,
  ITokenService,
  RefreshTokenPayload,
} from '../interfaces/ITokenService';

export interface JwtTokenConfig {
  accessSecret?: string;
  refreshSecret?: string;
  accessExpiresInSeconds?: number;
  refreshExpiresInSeconds?: number;
}

export class JwtTokenService implements ITokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessExpiresInSeconds: number;
  private readonly refreshExpiresInSeconds: number;

  constructor(config: JwtTokenConfig = {}) {
    this.accessSecret = config.accessSecret ?? env.JWT_ACCESS_SECRET;
    this.refreshSecret = config.refreshSecret ?? env.JWT_REFRESH_SECRET;
    this.accessExpiresInSeconds =
      config.accessExpiresInSeconds ?? env.JWT_ACCESS_EXPIRES_IN_SECONDS;
    this.refreshExpiresInSeconds =
      config.refreshExpiresInSeconds ?? env.JWT_REFRESH_EXPIRES_IN_SECONDS;
  }

  signAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.accessSecret, {
      expiresIn: this.accessExpiresInSeconds,
    });
  }

  signRefreshToken(payload: RefreshTokenPayload): string {
    return jwt.sign(payload, this.refreshSecret, {
      expiresIn: this.refreshExpiresInSeconds,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.accessSecret);
      if (typeof decoded === 'string' || !decoded.sub) {
        throw new AppError(
          AUTH_MESSAGES.ACCESS_TOKEN_INVALID,
          HTTP_STATUS.UNAUTHORIZED,
        );
      }
      return decoded as unknown as AccessTokenPayload;
    } catch {
      throw new AppError(
        AUTH_MESSAGES.ACCESS_TOKEN_INVALID,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const decoded = jwt.verify(token, this.refreshSecret);
      if (
        typeof decoded === 'string' ||
        !decoded.sub ||
        typeof decoded.sessionId !== 'string' ||
        typeof decoded.jti !== 'string'
      ) {
        throw new AppError(
          AUTH_MESSAGES.REFRESH_TOKEN_INVALID,
          HTTP_STATUS.UNAUTHORIZED,
        );
      }
      return {
        sub: decoded.sub,
        sessionId: decoded.sessionId,
        jti: decoded.jti,
      };
    } catch {
      throw new AppError(
        AUTH_MESSAGES.REFRESH_TOKEN_INVALID,
        HTTP_STATUS.UNAUTHORIZED,
      );
    }
  }
}
