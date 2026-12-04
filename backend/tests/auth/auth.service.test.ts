import { describe, expect, it, vi } from 'vitest';
import type { AppError } from '../../src/common/errors/AppError';
import { HTTP_STATUS } from '../../src/constants/httpStatus';
import { AUTH_MESSAGES } from '../../src/constants/messages';
import type {
  IOtpRepository,
  PendingRegistration,
} from '../../src/modules/auth/interfaces/IOtpRepository';
import type { IPasswordHasher } from '../../src/modules/auth/interfaces/IPasswordHasher';
import type {
  IRefreshTokenRepository,
  RefreshSessionRecord,
} from '../../src/modules/auth/interfaces/IRefreshTokenRepository';
import type {
  AuthUserEntity,
  IUserRepository,
} from '../../src/modules/auth/interfaces/IUserRepository';
import { AuthService } from '../../src/modules/auth/services/auth.service';
import { JwtTokenService } from '../../src/modules/auth/services/jwtToken.service';
import type { IEmailQueue } from '../../src/modules/email/interfaces/IEmailQueue';

describe('AuthService OTP registration and login/rotation/logout flow', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  function makeDeps(
    existingUser: AuthUserEntity | null = null,
    maxActiveSessions = 5,
  ) {
    let pending: PendingRegistration | null = null;
    const sessions = new Map<string, RefreshSessionRecord>();

    const userRepository: IUserRepository = {
      findByEmail: vi.fn().mockResolvedValue(existingUser),
      findByEmailForAuth: vi.fn().mockResolvedValue(existingUser),
      findById: vi.fn().mockResolvedValue(existingUser),
      create: vi.fn().mockImplementation(async (input) => ({
        id: 'user-123',
        name: input.name,
        email: input.email,
        role: input.role ?? 'user',
        isVerified: input.isVerified ?? true,
        createdAt: now,
        updatedAt: now,
      })),
    };

    const passwordHasher: IPasswordHasher = {
      hash: vi.fn().mockResolvedValue('$2b$12$hashedpassword'),
      compare: vi.fn().mockResolvedValue(true),
    };

    const otpRepository: IOtpRepository = {
      savePendingRegistration: vi.fn().mockImplementation(async (data) => {
        pending = data;
      }),
      getPendingRegistration: vi.fn().mockImplementation(async () => pending),
      updatePendingRegistration: vi.fn().mockImplementation(async (data) => {
        pending = data;
      }),
      deletePendingRegistration: vi.fn().mockImplementation(async () => {
        pending = null;
      }),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const refreshTokenRepository: IRefreshTokenRepository = {
      saveSession: vi
        .fn()
        .mockImplementation(async (session, _ttl, maxSessions = 5) => {
          const userSessions = Array.from(sessions.values())
            .filter(
              (s) =>
                s.userId === session.userId &&
                s.sessionId !== session.sessionId,
            )
            .sort((a, b) => a.updatedAt - b.updatedAt);

          if (userSessions.length >= maxSessions) {
            const evictCount = userSessions.length - maxSessions + 1;
            for (const old of userSessions.slice(0, evictCount)) {
              sessions.delete(`${old.userId}:${old.sessionId}`);
            }
          }

          sessions.set(`${session.userId}:${session.sessionId}`, session);
        }),
      findSession: vi.fn().mockImplementation(async (userId, sessionId) => {
        return sessions.get(`${userId}:${sessionId}`) ?? null;
      }),
      deleteSession: vi.fn().mockImplementation(async (userId, sessionId) => {
        sessions.delete(`${userId}:${sessionId}`);
      }),
      deleteAllUserSessions: vi.fn().mockImplementation(async (userId) => {
        for (const key of sessions.keys()) {
          if (key.startsWith(`${userId}:`)) {
            sessions.delete(key);
          }
        }
      }),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const tokenService = new JwtTokenService({
      accessSecret: 'test_access_secret_key_12345',
      refreshSecret: 'test_refresh_secret_key_12345',
      accessExpiresInSeconds: 900,
      refreshExpiresInSeconds: 604800,
    });

    const emailQueue: IEmailQueue = {
      enqueueOtpEmail: vi.fn().mockResolvedValue(undefined),
      enqueueWelcomeEmail: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    };

    const service = new AuthService(
      userRepository,
      passwordHasher,
      otpRepository,
      emailQueue,
      refreshTokenRepository,
      tokenService,
      {
        otpExpirySeconds: 600,
        resendCooldownSeconds: 60,
        maxAttempts: 3,
        refreshTokenTtlSeconds: 604800,
        maxActiveSessions,
      },
    );

    return {
      service,
      userRepository,
      passwordHasher,
      otpRepository,
      refreshTokenRepository,
      tokenService,
      emailQueue,
      sessions,
    };
  }

  const verifiedUser: AuthUserEntity = {
    id: 'user-123',
    name: 'Alice Smith',
    email: 'alice@example.com',
    passwordHash: '$2b$12$hashedpassword',
    role: 'user',
    isVerified: true,
    createdAt: now,
    updatedAt: now,
  };

  it('registerUser stores pending registration with hashed OTP in Redis and enqueues OTP email', async () => {
    const {
      service,
      userRepository,
      passwordHasher,
      otpRepository,
      emailQueue,
    } = makeDeps(null);

    const result = await service.registerUser({
      name: '  Alice Smith  ',
      email: '  Alice@Example.com ',
      password: 'Password123',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith(
      'alice@example.com',
    );
    expect(passwordHasher.hash).toHaveBeenCalledWith('Password123');
    expect(userRepository.create).not.toHaveBeenCalled();
    expect(otpRepository.savePendingRegistration).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Alice Smith',
        email: 'alice@example.com',
        passwordHash: '$2b$12$hashedpassword',
        attempts: 0,
      }),
      600,
    );
    expect(emailQueue.enqueueOtpEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'alice@example.com',
        name: 'Alice Smith',
        otp: expect.stringMatching(/^\d{6}$/),
        expiresInMinutes: 10,
      }),
    );
    expect(result).toEqual({
      email: 'alice@example.com',
      expiresInSeconds: 600,
    });
  });

  it('registerUser throws AppError (409) when email is already registered', async () => {
    const { service, passwordHasher, otpRepository, emailQueue } =
      makeDeps(verifiedUser);

    await expect(
      service.registerUser({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123',
      }),
    ).rejects.toMatchObject({
      name: 'AppError',
      statusCode: HTTP_STATUS.CONFLICT,
      message: AUTH_MESSAGES.EMAIL_ALREADY_REGISTERED,
    } satisfies Partial<AppError>);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(otpRepository.savePendingRegistration).not.toHaveBeenCalled();
    expect(emailQueue.enqueueOtpEmail).not.toHaveBeenCalled();
  });

  it('verifyRegistrationOtp verifies OTP, creates user in MongoDB, deletes OTP key, and enqueues welcome email', async () => {
    const { service, userRepository, otpRepository, emailQueue } =
      makeDeps(null);

    await service.registerUser({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const otpSent = vi.mocked(emailQueue.enqueueOtpEmail).mock.calls[0][0].otp;

    const user = await service.verifyRegistrationOtp({
      email: 'alice@example.com',
      otp: otpSent,
    });

    expect(userRepository.create).toHaveBeenCalledWith({
      name: 'Alice Smith',
      email: 'alice@example.com',
      passwordHash: '$2b$12$hashedpassword',
      isVerified: true,
    });
    expect(otpRepository.deletePendingRegistration).toHaveBeenCalledWith(
      'alice@example.com',
    );
    expect(emailQueue.enqueueWelcomeEmail).toHaveBeenCalledWith({
      email: 'alice@example.com',
      name: 'Alice Smith',
    });
    expect(user).toEqual({
      id: 'user-123',
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'user',
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  });

  it('verifyRegistrationOtp increments attempts on invalid OTP and deletes key after maxAttempts', async () => {
    const { service, userRepository, otpRepository } = makeDeps(null);

    await service.registerUser({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'Password123',
    });

    await expect(
      service.verifyRegistrationOtp({
        email: 'alice@example.com',
        otp: '000000',
      }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: AUTH_MESSAGES.OTP_INVALID,
    });
    expect(otpRepository.updatePendingRegistration).toHaveBeenCalledTimes(1);

    await expect(
      service.verifyRegistrationOtp({
        email: 'alice@example.com',
        otp: '000001',
      }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: AUTH_MESSAGES.OTP_INVALID,
    });

    await expect(
      service.verifyRegistrationOtp({
        email: 'alice@example.com',
        otp: '000002',
      }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
      message: AUTH_MESSAGES.OTP_MAX_ATTEMPTS_EXCEEDED,
    });

    expect(otpRepository.deletePendingRegistration).toHaveBeenCalledWith(
      'alice@example.com',
    );
    expect(userRepository.create).not.toHaveBeenCalled();
  });

  it('resendRegistrationOtp enforces cooldown and sends fresh OTP after cooldown', async () => {
    const { service, otpRepository, emailQueue } = makeDeps(null);

    await service.registerUser({
      name: 'Alice Smith',
      email: 'alice@example.com',
      password: 'Password123',
    });

    await expect(
      service.resendRegistrationOtp({ email: 'alice@example.com' }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
    });

    const pending =
      await otpRepository.getPendingRegistration('alice@example.com');
    if (pending) {
      pending.lastSentAt = Date.now() - 61_000;
    }

    const resent = await service.resendRegistrationOtp({
      email: 'alice@example.com',
    });

    expect(resent).toEqual({
      email: 'alice@example.com',
      expiresInSeconds: 600,
    });
    expect(emailQueue.enqueueOtpEmail).toHaveBeenCalledTimes(2);
  });

  it('login creates independent Redis sessions for multiple devices', async () => {
    const { service, sessions, tokenService } = makeDeps(verifiedUser);

    const device1 = await service.login(
      { email: 'alice@example.com', password: 'Password123' },
      { userAgent: 'Chrome', ipAddress: '10.0.0.1' },
    );
    const device2 = await service.login(
      { email: 'alice@example.com', password: 'Password123' },
      { userAgent: 'Safari', ipAddress: '10.0.0.2' },
    );

    expect(sessions.size).toBe(2);
    const payload1 = tokenService.verifyRefreshToken(device1.refreshToken);
    const payload2 = tokenService.verifyRefreshToken(device2.refreshToken);
    expect(payload1.sessionId).not.toBe(payload2.sessionId);
    expect(device1.user).not.toHaveProperty('passwordHash');
  });

  it('login throws 401 when password is invalid', async () => {
    const { service, passwordHasher } = makeDeps(verifiedUser);
    vi.mocked(passwordHasher.compare).mockResolvedValueOnce(false);

    await expect(
      service.login({ email: 'alice@example.com', password: 'WrongPassword' }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: AUTH_MESSAGES.INVALID_CREDENTIALS,
    });
  });

  it('refreshAccessToken rotates refresh token and revokes session on reuse', async () => {
    const { service, sessions, tokenService } = makeDeps(verifiedUser);

    const initial = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });
    const initialPayload = tokenService.verifyRefreshToken(
      initial.refreshToken,
    );

    const rotated = await service.refreshAccessToken(initial.refreshToken);
    const rotatedPayload = tokenService.verifyRefreshToken(
      rotated.refreshToken,
    );

    expect(rotatedPayload.sessionId).toBe(initialPayload.sessionId);
    expect(rotatedPayload.jti).not.toBe(initialPayload.jti);
    expect(rotated.refreshToken).not.toBe(initial.refreshToken);

    await expect(
      service.refreshAccessToken(initial.refreshToken),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: AUTH_MESSAGES.REFRESH_TOKEN_REUSE_DETECTED,
    });

    expect(sessions.size).toBe(0);
  });

  it('logout removes only current device session unless allDevices is true', async () => {
    const { service, sessions } = makeDeps(verifiedUser);

    const device1 = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });
    const device2 = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });

    expect(sessions.size).toBe(2);

    await service.logout(device1.refreshToken, false);
    expect(sessions.size).toBe(1);

    await expect(
      service.refreshAccessToken(device1.refreshToken),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
    });

    const refreshedDevice2 = await service.refreshAccessToken(
      device2.refreshToken,
    );
    expect(refreshedDevice2.accessToken).toBeTruthy();

    await service.logout(refreshedDevice2.refreshToken, true);
    expect(sessions.size).toBe(0);
  });

  it('getCurrentUser returns UserResponseDto and throws 401 if user does not exist', async () => {
    const { service, userRepository } = makeDeps(verifiedUser);

    const currentUser = await service.getCurrentUser('user-123');
    expect(currentUser).toEqual({
      id: 'user-123',
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'user',
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findById).mockResolvedValueOnce(null);
    await expect(service.getCurrentUser('missing')).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: AUTH_MESSAGES.USER_NOT_FOUND,
    });
  });

  it('evicts the oldest device session when logins exceed maxActiveSessions', async () => {
    const { service, sessions } = makeDeps(verifiedUser, 2);

    const first = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });
    await new Promise((resolve) => setTimeout(resolve, 2));
    const second = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });
    await new Promise((resolve) => setTimeout(resolve, 2));
    const third = await service.login({
      email: 'alice@example.com',
      password: 'Password123',
    });

    expect(sessions.size).toBe(2);

    await expect(
      service.refreshAccessToken(first.refreshToken),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
    });

    const rotatedSecond = await service.refreshAccessToken(second.refreshToken);
    expect(rotatedSecond.accessToken).toBeTruthy();

    const rotatedThird = await service.refreshAccessToken(third.refreshToken);
    expect(rotatedThird.accessToken).toBeTruthy();
  });
});
