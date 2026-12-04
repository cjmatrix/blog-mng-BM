import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { AuthController } from '../../src/modules/auth/controllers/auth.controller';
import { IPasswordHasher } from '../../src/modules/auth/interfaces/IPasswordHasher';
import {
  CreateUserInput,
  IUserRepository,
  UserEntity,
} from '../../src/modules/auth/interfaces/IUserRepository';
import { AuthService } from '../../src/modules/auth/services/auth.service';
import { BcryptPasswordHasher } from '../../src/modules/auth/services/bcryptPasswordHasher';

class InMemoryUserRepository implements IUserRepository {
  private users: UserEntity[] = [];

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(data: CreateUserInput): Promise<UserEntity> {
    const now = new Date();
    const user: UserEntity = {
      id: `user-${this.users.length + 1}`,
      name: data.name,
      email: data.email,
      role: data.role ?? 'user',
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(user);
    return user;
  }
}

function buildTestApp(repo: IUserRepository = new InMemoryUserRepository()) {
  const hasher: IPasswordHasher = new BcryptPasswordHasher(4);
  const service = new AuthService(repo, hasher);
  const controller = new AuthController(service);
  return createApp({ authController: controller });
}

describe('POST /api/v1/auth/register', () => {
  it('registers a user and returns 201 without password fields', async () => {
    const app = buildTestApp();

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'Jane@Example.com',
      password: 'StrongPassword1',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('User registered successfully');
    expect(response.body.data.user).toMatchObject({
      id: 'user-1',
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
    });
    expect(response.body.data.user).not.toHaveProperty('password');
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('returns 400 with validation errors for invalid payload', async () => {
    const app = buildTestApp();

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Validation failed');
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(response.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('returns 409 when registering a duplicate email', async () => {
    const app = buildTestApp();

    await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword1',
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

  it('maps MongoDB duplicate key (11000) errors to 409 Conflict', async () => {
    const raceConditionRepo: IUserRepository = {
      findByEmail: async () => null,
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

    const app = buildTestApp(raceConditionRepo);

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'StrongPassword1',
    });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toEqual([
      { field: 'email', message: 'email is already in use' },
    ]);
  });

  it('returns 200 on /health and 404 on unknown routes', async () => {
    const app = buildTestApp();

    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ status: 'ok' });

    const missing = await request(app).get('/api/v1/unknown');
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });
});
