import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { AppError } from '../../../common/errors/AppError';
import { env } from '../../../config/env';
import { AUTH_COOKIE_NAMES } from '../../../constants/cookies';
import { HTTP_STATUS } from '../../../constants/httpStatus';
import { AUTH_MESSAGES } from '../../../constants/messages';
import type { LoginDto, LogoutDto } from '../dtos/login.dto';
import type {
  RegisterUserDto,
  ResendOtpDto,
  VerifyOtpDto,
} from '../dtos/registerUser.dto';
import type { IAuthService } from '../interfaces/IAuthService';

export interface AuthCookieConfig {
  accessMaxAgeMs?: number;
  refreshMaxAgeMs?: number;
  isProduction?: boolean;
}

export class AuthController {
  private readonly accessMaxAgeMs: number;
  private readonly refreshMaxAgeMs: number;
  private readonly isProduction: boolean;

  constructor(
    private readonly authService: IAuthService,
    cookieConfig: AuthCookieConfig = {},
  ) {
    this.accessMaxAgeMs =
      cookieConfig.accessMaxAgeMs ?? env.JWT_ACCESS_EXPIRES_IN_SECONDS * 1000;
    this.refreshMaxAgeMs =
      cookieConfig.refreshMaxAgeMs ?? env.JWT_REFRESH_EXPIRES_IN_SECONDS * 1000;
    this.isProduction =
      cookieConfig.isProduction ?? env.NODE_ENV === 'production';
  }

  register = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const dto = req.body as RegisterUserDto;
      const result = await this.authService.registerUser(dto);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.OTP_SENT,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  verifyOtp = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const dto = req.body as VerifyOtpDto;
      const user = await this.authService.verifyRegistrationOtp(dto);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: AUTH_MESSAGES.OTP_VERIFIED_AND_REGISTERED,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  };

  resendOtp = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const dto = req.body as ResendOtpDto;
      const result = await this.authService.resendRegistrationOtp(dto);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.OTP_RESENT,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const dto = req.body as LoginDto;
      const result = await this.authService.login(dto, {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip,
      });

      this.setAuthCookies(res, result.accessToken, result.refreshToken);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.LOGIN_SUCCESS,
        data: {
          user: result.user,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  refreshAccessToken = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const refreshToken = req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] as
        | string
        | undefined;

      const result = await this.authService.refreshAccessToken(
        refreshToken ?? '',
        {
          userAgent: req.get('user-agent'),
          ipAddress: req.ip,
        },
      );

      this.setAuthCookies(res, result.accessToken, result.refreshToken);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.TOKEN_REFRESHED,
        data: {
          user: result.user,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = (req.body ?? {}) as LogoutDto;
      const refreshToken = req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] as
        | string
        | undefined;

      await this.authService.logout(refreshToken, Boolean(body.allDevices));
      this.clearAuthCookies(res);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.LOGOUT_SUCCESS,
      });
    } catch (error) {
      next(error);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user?.sub;
      if (!userId) {
        throw new AppError(
          AUTH_MESSAGES.ACCESS_TOKEN_MISSING,
          HTTP_STATUS.UNAUTHORIZED,
        );
      }

      const user = await this.authService.getCurrentUser(userId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        message: AUTH_MESSAGES.USER_FETCHED,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  };

  private baseCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'none',
      secure: this.isProduction,
      path: '/',
    };
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const base = this.baseCookieOptions();
    res.cookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
      ...base,
      maxAge: this.accessMaxAgeMs,
    });
    res.cookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
      ...base,
      maxAge: this.refreshMaxAgeMs,
    });
  }

  private clearAuthCookies(res: Response): void {
    const base = this.baseCookieOptions();
    res.clearCookie(AUTH_COOKIE_NAMES.ACCESS_TOKEN, base);
    res.clearCookie(AUTH_COOKIE_NAMES.REFRESH_TOKEN, base);
  }
}
