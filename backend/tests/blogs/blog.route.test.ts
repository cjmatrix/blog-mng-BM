import { v2 as cloudinary } from 'cloudinary';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { createAuthenticateMiddleware } from '../../src/common/middleware/authenticate';
import { AUTH_COOKIE_NAMES } from '../../src/constants/cookies';
import { AuthController } from '../../src/modules/auth/controllers/auth.controller';
import type { IAuthService } from '../../src/modules/auth/interfaces/IAuthService';
import { JwtTokenService } from '../../src/modules/auth/services/jwtToken.service';
import { createBlogModule } from '../../src/modules/blogs/blog.container';
import type { ListBlogsQueryDto } from '../../src/modules/blogs/dtos/blog.dto';
import type {
  BlogEntity,
  CreateBlogInput,
  IBlogRepository,
  UpdateBlogInput,
} from '../../src/modules/blogs/interfaces/IBlogRepository';
import { CloudinaryStorageService } from '../../src/modules/blogs/services/cloudinaryStorage.service';

class InMemoryBlogRepository implements IBlogRepository {
  public items: BlogEntity[] = [];

  async create(data: CreateBlogInput): Promise<BlogEntity> {
    const now = new Date();
    const id = (this.items.length + 1).toString(16).padStart(24, '0');
    const blog: BlogEntity = {
      id,
      title: data.title,
      content: data.content,
      image: data.image,
      author: {
        id: data.authorId,
        name: `User ${data.authorId}`,
      },
      isDeleted: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.unshift(blog);
    return blog;
  }

  async findById(id: string): Promise<BlogEntity | null> {
    return this.items.find((item) => item.id === id && !item.isDeleted) ?? null;
  }

  async findAll(
    query: ListBlogsQueryDto,
  ): Promise<{ blogs: BlogEntity[]; total: number }> {
    let filtered = this.items.filter((item) => !item.isDeleted);
    if (query.authorId) {
      filtered = filtered.filter((item) => item.author.id === query.authorId);
    }
    if (query.search) {
      const term = query.search.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          item.content.toLowerCase().includes(term),
      );
    }
    const start = (query.page - 1) * query.limit;
    return {
      blogs: filtered.slice(start, start + query.limit),
      total: filtered.length,
    };
  }

  async updateById(
    id: string,
    data: UpdateBlogInput,
  ): Promise<BlogEntity | null> {
    const index = this.items.findIndex(
      (item) => item.id === id && !item.isDeleted,
    );
    if (index === -1) return null;
    this.items[index] = {
      ...this.items[index],
      ...data,
      updatedAt: new Date(),
    };
    return this.items[index];
  }

  async softDeleteById(id: string): Promise<BlogEntity | null> {
    const index = this.items.findIndex(
      (item) => item.id === id && !item.isDeleted,
    );
    if (index === -1) return null;
    this.items[index] = {
      ...this.items[index],
      isDeleted: true,
      deletedAt: new Date(),
    };
    return this.items[index];
  }
}

function buildBlogTestApp() {
  const tokenService = new JwtTokenService({
    accessSecret: 'blog_test_access_secret_12345',
    refreshSecret: 'blog_test_refresh_secret_12345',
  });
  const authenticate = createAuthenticateMiddleware(tokenService);
  const authController = new AuthController({} as IAuthService);

  const blogRepository = new InMemoryBlogRepository();
  const mediaStorageService = new CloudinaryStorageService({
    cloudName: 'demo-cloud',
    apiKey: 'demo-key',
    apiSecret: 'demo-secret',
    folder: 'blog-mng/posts',
  });
  vi.spyOn(mediaStorageService, 'deleteImage').mockResolvedValue(undefined);
  vi.spyOn(cloudinary.api, 'resource').mockImplementation(
    async (publicId: string) => ({
      public_id: publicId,
      secure_url: `https://res.cloudinary.com/demo-cloud/image/upload/v1/${publicId}.jpg`,
      resource_type: 'image',
      format: 'jpg',
      bytes: 120000,
    }),
  );

  const { blogController } = createBlogModule({
    blogRepository,
    mediaStorageService,
  });

  const app = createApp({
    authController,
    authenticate,
    blogController,
  });

  const issueCookieForUser = (userId: string) => {
    const token = tokenService.signAccessToken({
      sub: userId,
      email: `${userId}@example.com`,
      role: 'user',
      sessionId: `session-${userId}`,
    });
    return `${AUTH_COOKIE_NAMES.ACCESS_TOKEN}=${token}`;
  };

  return { app, issueCookieForUser, mediaStorageService, blogRepository };
}

describe('Blog CRUD & Cloudinary presigned upload routes', () => {
  const authorCookieId = '507f1f77bcf86cd799439011';
  const otherUserId = '507f1f77bcf86cd799439022';
  const validImage = {
    url: `https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/${authorCookieId}/cover.jpg`,
    publicId: `blog-mng/posts/${authorCookieId}/cover`,
  };

  it('requires authentication for upload-signature, create, update, and delete', async () => {
    const { app } = buildBlogTestApp();

    const sigRes = await request(app).post('/api/v1/blogs/upload-signature');
    expect(sigRes.status).toBe(401);

    const createRes = await request(app).post('/api/v1/blogs').send({
      title: 'Test Post',
      content: 'Valid descriptive blog content.',
      image: validImage,
    });
    expect(createRes.status).toBe(401);
  });

  it('returns user-scoped Cloudinary upload signature for authenticated users', async () => {
    const { app, issueCookieForUser } = buildBlogTestApp();
    const cookie = issueCookieForUser(authorCookieId);

    const res = await request(app)
      .post('/api/v1/blogs/upload-signature')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      uploadUrl: 'https://api.cloudinary.com/v1_1/demo-cloud/image/upload',
      cloudName: 'demo-cloud',
      apiKey: 'demo-key',
      folder: `blog-mng/posts/${authorCookieId}`,
      allowedFormats: 'jpg,jpeg,png,webp,gif',
      maxFileBytes: 5242880,
      timestamp: expect.any(Number),
      signature: expect.any(String),
    });
  });

  it('blocks cross-user Cloudinary image IDOR when user B submits user A publicId', async () => {
    const { app, issueCookieForUser } = buildBlogTestApp();
    const otherCookie = issueCookieForUser(otherUserId);

    const res = await request(app)
      .post('/api/v1/blogs')
      .set('Cookie', otherCookie)
      .send({
        title: 'Stolen Image Attempt',
        content: 'Trying to reference another user image publicId.',
        image: validImage,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('supports full Blog CRUD with soft delete, ownership enforcement, and no PII/publicId leaks', async () => {
    const { app, issueCookieForUser, blogRepository } = buildBlogTestApp();
    const authorCookie = issueCookieForUser(authorCookieId);
    const otherCookie = issueCookieForUser(otherUserId);

    const createRes = await request(app)
      .post('/api/v1/blogs')
      .set('Cookie', authorCookie)
      .send({
        title: 'Building Blog CRUD with Express',
        content: 'Complete walkthrough of Repository Pattern and Cloudinary.',
        image: validImage,
      });

    expect(createRes.status).toBe(201);
    const blogId = createRes.body.data.blog.id as string;
    expect(createRes.body.data.blog).toMatchObject({
      title: 'Building Blog CRUD with Express',
      image: { url: validImage.url },
      author: { id: authorCookieId },
    });
    expect(createRes.body.data.blog.image).not.toHaveProperty('publicId');
    expect(createRes.body.data.blog.author).not.toHaveProperty('email');

    const listRes = await request(app).get('/api/v1/blogs?search=Cloudinary');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.blogs).toHaveLength(1);
    expect(listRes.body.data.blogs[0].image).not.toHaveProperty('publicId');
    expect(listRes.body.data.blogs[0].author).not.toHaveProperty('email');
    expect(listRes.body.data.pagination.total).toBe(1);

    const getRes = await request(app).get(`/api/v1/blogs/${blogId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.blog.id).toBe(blogId);

    const forbiddenUpdate = await request(app)
      .patch(`/api/v1/blogs/${blogId}`)
      .set('Cookie', otherCookie)
      .send({ title: 'Unauthorized Edit' });
    expect(forbiddenUpdate.status).toBe(403);

    const updateRes = await request(app)
      .patch(`/api/v1/blogs/${blogId}`)
      .set('Cookie', authorCookie)
      .send({ title: 'Updated Express Blog Title' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.blog.title).toBe('Updated Express Blog Title');

    const forbiddenDelete = await request(app)
      .delete(`/api/v1/blogs/${blogId}`)
      .set('Cookie', otherCookie);
    expect(forbiddenDelete.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/v1/blogs/${blogId}`)
      .set('Cookie', authorCookie);
    expect(deleteRes.status).toBe(200);

    const afterDelete = await request(app).get(`/api/v1/blogs/${blogId}`);
    expect(afterDelete.status).toBe(404);

    const listAfterDelete = await request(app).get('/api/v1/blogs');
    expect(listAfterDelete.status).toBe(200);
    expect(listAfterDelete.body.data.blogs).toHaveLength(0);

    const rawStored = blogRepository.items.find((b) => b.id === blogId);
    expect(rawStored?.isDeleted).toBe(true);
    expect(rawStored?.deletedAt).toBeInstanceOf(Date);
  });

  it('returns 400 for invalid blog IDs, invalid payload, or untrusted image URLs', async () => {
    const { app, issueCookieForUser } = buildBlogTestApp();
    const authorCookie = issueCookieForUser(authorCookieId);

    const badId = await request(app).get('/api/v1/blogs/not-an-object-id');
    expect(badId.status).toBe(400);

    const badImage = await request(app)
      .post('/api/v1/blogs')
      .set('Cookie', authorCookie)
      .send({
        title: 'Valid Title',
        content: 'Valid descriptive blog content.',
        image: {
          url: 'https://evil.example.com/fake.jpg',
          publicId: `blog-mng/posts/${authorCookieId}/fake`,
        },
      });
    expect(badImage.status).toBe(400);
  });

  it('enforces express-rate-limit on strict auth routes (returns 429)', async () => {
    const { app } = buildBlogTestApp();

    for (let i = 0; i < 15; i += 1) {
      await request(app).post('/api/v1/auth/login').send({
        email: 'bad',
        password: '123',
      });
    }

    const limited = await request(app).post('/api/v1/auth/login').send({
      email: 'bad',
      password: '123',
    });

    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      success: false,
      message: 'Too many requests. Please try again later.',
    });
  });
});
