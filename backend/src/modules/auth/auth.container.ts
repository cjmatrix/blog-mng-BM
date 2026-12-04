import type { RequestHandler } from 'express';
import { createAuthenticateMiddleware } from '../../common/middleware/authenticate';
import { createRedisConnection } from '../../config/redis';
import { createEmailModule } from '../email/email.container';
import type { IEmailQueue } from '../email/interfaces/IEmailQueue';
import { AuthController } from './controllers/auth.controller';
import type { IOtpRepository } from './interfaces/IOtpRepository';
import type { IRefreshTokenRepository } from './interfaces/IRefreshTokenRepository';
import type { ITokenService } from './interfaces/ITokenService';
import { RedisOtpRepository } from './repositories/redisOtp.repository';
import { RedisRefreshTokenRepository } from './repositories/redisRefreshToken.repository';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { BcryptPasswordHasher } from './services/bcryptPasswordHasher';
import { JwtTokenService } from './services/jwtToken.service';

export interface AuthModuleDependencies {
  emailQueue?: IEmailQueue;
  otpRepository?: IOtpRepository;
  refreshTokenRepository?: IRefreshTokenRepository;
  tokenService?: ITokenService;
}

export interface AuthModule {
  userRepository: UserRepository;
  otpRepository: IOtpRepository;
  refreshTokenRepository: IRefreshTokenRepository;
  passwordHasher: BcryptPasswordHasher;
  tokenService: ITokenService;
  authenticate: RequestHandler;
  authService: AuthService;
  authController: AuthController;
}

export function createAuthModule(
  deps: AuthModuleDependencies = {},
): AuthModule {
  const userRepository = new UserRepository();
  const otpRepository =
    deps.otpRepository ?? new RedisOtpRepository(createRedisConnection());
  const refreshTokenRepository =
    deps.refreshTokenRepository ??
    new RedisRefreshTokenRepository(createRedisConnection());
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = deps.tokenService ?? new JwtTokenService();
  const authenticate = createAuthenticateMiddleware(tokenService);
  const emailQueue = deps.emailQueue ?? createEmailModule().emailQueue;
  const authService = new AuthService(
    userRepository,
    passwordHasher,
    otpRepository,
    emailQueue,
    refreshTokenRepository,
    tokenService,
  );
  const authController = new AuthController(authService);

  return {
    userRepository,
    otpRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
    authenticate,
    authService,
    authController,
  };
}
