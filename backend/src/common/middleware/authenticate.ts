import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AUTH_COOKIE_NAMES } from '../../constants/cookies';
import { HTTP_STATUS } from '../../constants/httpStatus';
import { AUTH_MESSAGES } from '../../constants/messages';
import type { ITokenService } from '../../modules/auth/interfaces/ITokenService';
import { AppError } from '../errors/AppError';

export function createAuthenticateMiddleware(
  tokenService: ITokenService,
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const accessToken = req.cookies?.[AUTH_COOKIE_NAMES.ACCESS_TOKEN] as
      | string
      | undefined;

    if (!accessToken) {
      next(
        new AppError(
          AUTH_MESSAGES.ACCESS_TOKEN_MISSING,
          HTTP_STATUS.UNAUTHORIZED,
        ),
      );
      return;
    }

    try {
      req.user = tokenService.verifyAccessToken(accessToken);
      next();
    } catch (error) {
      next(error);
    }
  };
}
