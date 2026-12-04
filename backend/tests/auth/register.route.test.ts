import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { createAuthenticateMiddleware } from '../../src/common/middleware/authenticate';
import { AuthController } from '../../src/modules/auth/controllers/auth.controller';
import {
  IOtpRepository,
  PendingRegistration,
} from '../../src/modules/auth/interfaces/IOtpRepository';
import { IPasswordHasher } from '../../src/modules/auth/interfaces/IPasswordHasher';
import {
  IRefreshTokenRepository,
  RefreshSessionRecord,
} from '../../src/modules/auth/interfaces/IRefreshTokenRepository';
import {
  AuthUserEntity,
  CreateUserInput,
  IUserRepository,
  UserEntity,
} from '../../src/modules/auth/interfaces/IUserRepository';
import { AuthService } from '../../src/modules/auth/services/auth.service';
import { BcryptPasswordHasher } from '../../src/modules/auth/services/bcryptPasswordHasher';
import { JwtTokenService } from '../../src/modules/auth/services/jwtToken.service';
import { IEmailQueue } from '../../src/modules/email/interfaces/IEmailQueue';

class InMemoryUserRepository implements IUserRepository {
  private users: AuthUserEntity[] = [];

  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = this.users.find((u) => u.email === email.toLowerCase());
    if (!user) return null;
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }

  async findByEmailForAuth(email: string): Promise<AuthUserEntity | null> {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = this.users.find((u) => u.id === id);
    if (!user) return null;
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }

  async create(data: CreateUserInput): Promise<UserEntity> {
    const now = new Date();
    const user: AuthUserEntity = {
      id: `user-${this.users.length + 1}`,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role ?? 'user',
      isVerified: data.isVerified ?? false,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(user);
    const { passwordHash: _passwordHash, ...rest } = user;
    return rest;
  }
}

class InMemoryOtpRepository implements IOtpRepository {
  private store = new Map<string, PendingRegistration>();

  async savePendingRegistration(
    data: PendingRegistration,
    _ttlSeconds: number,
  ): Promise<void> {
    this.store.set(data.email.toLowerCase(), { ...data });
  }

  async getPendingRegistration(
    email: string,
  ): Promise<PendingRegistration | null> {
    return this.store.get(email.toLowerCase()) ?? null;
  }

  async updatePendingRegistration(data: PendingRegistration): Promise<void> {
    if (this.store.has(data.email.toLowerCase())) {
      this.store.set(data.email.toLowerCase(), { ...data });
    }
  }

  async deletePendingRegistration(email: string): Promise<void> {
    this.store.delete(email.toLowerCase());
  }

  async close(): Promise<void> {}
}

class InMemoryRefreshTokenRepository implements IRefreshTokenRepository {
  private sessions = new Map<string, RefreshSessionRecord>();

  async saveSession(
    session: RefreshSessionRecord,
    _ttlSeconds: number,
  ): Promise<void> {
    this.sessions.set(`${session.userId}:${session.sessionId}`, { ...session });
  }

  async findSession(
    userId: string,
    sessionId: string,
  ): Promise<RefreshSessionRecord | null> {
    return this.sessions.get(`${userId}:${sessionId}`) ?? null;
  }

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    this.sessions.delete(`${userId}:${sessionId}`);
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    for (const key of this.sessions.keys()) {
      if (key.startsWith(`${userId}:`)) {
        this.sessions.delete(key);
      }
    }
  }

  async close(): Promise<void> {}
}

function buildTestApp(repo: IUserRepository = new InMemoryUserRepository()) {
  const hasher: IPasswordHasher = new BcryptPasswordHasher(4);
  const otpRepo = new InMemoryOtpRepository();
  const refreshRepo = new InMemoryRefreshTokenRepository();
  const tokenService = new JwtTokenService({
    accessSecret: 'route_test_access_secret_12345',
    refreshSecret: 'route_test_refresh_secret_12345',
    accessExpiresInSeconds: 900,
    refreshExpiresInSeconds: 604800,
  });
  const enqueueOtpEmail = vi.fn().mockResolvedValue(undefined);
  const enqueueWelcomeEmail = vi.fn().mockResolvedValue(undefined);
  const emailQueue: IEmailQueue = {
    enqueueOtpEmail,
    enqueueWelcomeEmail,
    close: vi.fn().mockResolvedValue(undefined),
  };

  const service = new AuthService(
    repo,
    hasher,
    otpRepo,
    emailQueue,
    refreshRepo,
    tokenService,
    {
      otpExpirySeconds: 600,
      resendCooldownSeconds: 60,
      maxAttempts: 5,
      refreshTokenTtlSeconds: 604800,
    },
  );
  const controller = new AuthController(service);
  const authenticate = createAuthenticateMiddleware(tokenService);
  return {
    app: createApp({ authController: controller, authenticate }),
    enqueueOtpEmail,
    enqueueWelcomeEmail,
    otpRepo,
  };
}

describe('Auth registration + OTP verification + login/refresh/logout routes', () => {
  it('POST /register sends OTP and POST /verify-otp completes registration (201)', async () => {
    const { app, enqueueOtpEmail, enqueueWelcomeEmail } = buildTestApp();

    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'Jane@Example.com',
        password: 'StrongPassword1',
      });

    expect(registerRes.status).toBe(200);
    expect(registerRes.body).toEqual({
      success: true,
      message: 'Verification OTP sent to your email',
      data: {
        email: 'jane@example.com',
        expiresInSeconds: 600,
      },
    });
    expect(enqueueOtpEmail).toHaveBeenCalledTimes(1);

    const otp = enqueueOtpEmail.mock.calls[0][0].otp as string;

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({
        email: 'jane@example.com',
        otp,
      });

    expect(verifyRes.status).toBe(201);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.message).toBe(
      'Email verified and user registered successfully',
    );
    expect(verifyRes.body.data.user).toMatchObject({
      id: 'user-1',
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
      isVerified: true,
    });
    expect(verifyRes.body.data.user).not.toHaveProperty('password');
    expect(verifyRes.body.data.user).not.toHaveProperty('passwordHash');
    expect(enqueueWelcomeEmail).toHaveBeenCalledTimes(1);
  });

  it('POST /login sets accessToken & refreshToken cookies, POST /refresh-token rotates them, and POST /logout clears session', async () => {
    const { app, enqueueOtpEmail } = buildTestApp();

    await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });

    const otp = enqueueOtpEmail.mock.calls[0][0].otp as string;
    await request(app).post('/api/v1/auth/verify-otp').send({
      email: 'jane@example.com',
      otp,
    });

    const device1Agent = request.agent(app);
    const device2Agent = request.agent(app);

    const loginRes1 = await device1Agent.post('/api/v1/auth/login').send({
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });

    expect(loginRes1.status).toBe(200);
    expect(loginRes1.body.success).toBe(true);
    expect(loginRes1.body.message).toBe('Login successful');
    expect(loginRes1.body.data.user).toMatchObject({
      email: 'jane@example.com',
      isVerified: true,
    });
    expect(loginRes1.body.data).not.toHaveProperty('accessToken');
    const cookies1 = loginRes1.headers['set-cookie'] as unknown as string[];
    expect(
      cookies1.some(
        (c) => c.startsWith('accessToken=') && c.includes('HttpOnly'),
      ),
    ).toBe(true);
    expect(
      cookies1.some(
        (c) => c.startsWith('refreshToken=') && c.includes('HttpOnly'),
      ),
    ).toBe(true);

    const loginRes2 = await device2Agent.post('/api/v1/auth/login').send({
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });
    expect(loginRes2.status).toBe(200);

    const refreshRes1 = await device1Agent.post('/api/v1/auth/refresh-token');
    expect(refreshRes1.status).toBe(200);
    expect(refreshRes1.body.message).toBe('Access token refreshed successfully');
    expect(refreshRes1.body.data.user).toMatchObject({
      email: 'jane@example.com',
    });
    expect(refreshRes1.body.data).not.toHaveProperty('accessToken');

    const logoutRes1 = await device1Agent.post('/api/v1/auth/logout');
    expect(logoutRes1.status).toBe(200);
    expect(logoutRes1.body.message).toBe('Logged out successfully');

    const afterLogoutRefresh1 = await device1Agent.post(
      '/api/v1/auth/refresh-token',
    );
    expect(afterLogoutRefresh1.status).toBe(401);

    const refreshRes2 = await device2Agent.post('/api/v1/auth/refresh-token');
    expect(refreshRes2.status).toBe(200);

    const meRes2 = await device2Agent.get('/api/v1/auth/me');
    expect(meRes2.status).toBe(200);
    expect(meRes2.body.data.user).toMatchObject({
      email: 'jane@example.com',
      isVerified: true,
    });

    const unauthMe = await request(app).get('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);

    const loggedOutMe = await device1Agent.get('/api/v1/auth/me');
    expect(loggedOutMe.status).toBe(401);
  });

  it('returns 400 with validation errors for invalid register or verify-otp payload', async () => {
    const { app } = buildTestApp();

    const registerRes = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });

    expect(registerRes.status).toBe(400);
    expect(registerRes.body.success).toBe(false);
    expect(registerRes.body.errors.length).toBeGreaterThanOrEqual(3);

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({
        email: 'bad-email',
        otp: '12',
      });

    expect(verifyRes.status).toBe(400);
    expect(verifyRes.body.success).toBe(false);
  });

  it('returns 409 when registering a duplicate verified email', async () => {
    const { app, enqueueOtpEmail } = buildTestApp();

    await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });

    const otp = enqueueOtpEmail.mock.calls[0][0].otp as string;
    await request(app).post('/api/v1/auth/verify-otp').send({
      email: 'jane@example.com',
      otp,
    });

    const duplicate = await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Two',
      email: 'JANE@example.com',
      password: 'StrongPassword1',
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({
      success: false,
      message: 'Email is already registered',
      errors: [{ field: 'email', message: 'Email is already in use' }],
    });
  });

  it('maps MongoDB duplicate key (11000) errors to 409 Conflict during verification', async () => {
    const raceConditionRepo: IUserRepository = {
      findByEmail: async () => null,
      findByEmailForAuth: async () => null,
      findById: async () => null,
      create: async () => {
        const err = new Error('E11000 duplicate key error') as Error & {
          code: number;
          keyValue: Record<string, unknown>;
        };
        err.code = 11000;
        err.keyValue = { email: 'jane@example.com' };
        throw err;
      },
    };

    const { app, enqueueOtpEmail } = buildTestApp(raceConditionRepo);

    await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });

    const otp = enqueueOtpEmail.mock.calls[0][0].otp as string;
    const response = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: 'jane@example.com', otp });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toEqual([
      { field: 'email', message: 'email is already in use' },
    ]);
  });

  it('returns 200 on /health and 404 on unknown routes', async () => {
    const { app } = buildTestApp();

    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ status: 'ok' });

    const missing = await request(app).get('/api/v1/unknown');
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });
});
