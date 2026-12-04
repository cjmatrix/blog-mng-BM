import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/common/errors/AppError';
import { HTTP_STATUS } from '../../src/constants/httpStatus';
import { BLOG_MESSAGES } from '../../src/constants/messages';
import type {
  BlogEntity,
  IBlogRepository,
} from '../../src/modules/blogs/interfaces/IBlogRepository';
import type { IMediaStorageService } from '../../src/modules/blogs/interfaces/IMediaStorageService';
import { BlogService } from '../../src/modules/blogs/services/blog.service';

describe('BlogService', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const sampleBlog: BlogEntity = {
    id: '507f1f77bcf86cd799439011',
    title: 'Initial Blog Title',
    content: 'This is a descriptive blog content with enough length.',
    image: {
      url: 'https://res.cloudinary.com/demo/image/upload/v1/blog-mng/posts/author-1/old.jpg',
      publicId: 'blog-mng/posts/author-1/old',
    },
    author: {
      id: 'author-1',
      name: 'Alice',
    },
    isDeleted: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  function makeDeps(existing: BlogEntity | null = sampleBlog) {
    const blogRepository: IBlogRepository = {
      create: vi.fn().mockResolvedValue(sampleBlog),
      findById: vi.fn().mockResolvedValue(existing),
      findAll: vi.fn().mockResolvedValue({ blogs: [sampleBlog], total: 1 }),
      updateById: vi.fn().mockResolvedValue(sampleBlog),
      softDeleteById: vi.fn().mockResolvedValue({
        ...sampleBlog,
        isDeleted: true,
        deletedAt: now,
      }),
    };

    const mediaStorageService: IMediaStorageService = {
      generateUploadSignature: vi.fn().mockImplementation((userId: string) => ({
        uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
        cloudName: 'demo',
        apiKey: 'key',
        timestamp: 1700000000,
        signature: 'sig',
        folder: `blog-mng/posts/${userId}`,
        allowedFormats: 'jpg,jpeg,png,webp,gif',
        maxFileBytes: 5242880,
      })),
      verifyUploadedImage: vi.fn().mockImplementation(async (image) => image),
      deleteImage: vi.fn().mockResolvedValue(undefined),
    };

    const service = new BlogService(blogRepository, mediaStorageService);
    return { service, blogRepository, mediaStorageService };
  }

  it('createBlog verifies image for authorId, persists blog, and strips publicId from response', async () => {
    const { service, blogRepository, mediaStorageService } = makeDeps();

    const created = await service.createBlog('author-1', {
      title: '  My First Post  ',
      content: '  Some descriptive blog content here.  ',
      image: {
        url: 'https://res.cloudinary.com/demo/image/upload/v1/blog-mng/posts/author-1/old.jpg',
        publicId: 'blog-mng/posts/author-1/old',
      },
    });

    expect(mediaStorageService.verifyUploadedImage).toHaveBeenCalledWith(
      {
        url: 'https://res.cloudinary.com/demo/image/upload/v1/blog-mng/posts/author-1/old.jpg',
        publicId: 'blog-mng/posts/author-1/old',
      },
      'author-1',
    );
    expect(blogRepository.create).toHaveBeenCalledTimes(1);
    expect(created.id).toBe(sampleBlog.id);
    expect(created.image).toEqual({
      url: sampleBlog.image.url,
    });
    expect(created.image).not.toHaveProperty('publicId');
  });

  it('createBlog rejects when verifyUploadedImage throws 400', async () => {
    const { service, blogRepository, mediaStorageService } = makeDeps();
    vi.mocked(mediaStorageService.verifyUploadedImage).mockRejectedValueOnce(
      new AppError(BLOG_MESSAGES.INVALID_IMAGE_SOURCE, HTTP_STATUS.BAD_REQUEST),
    );

    await expect(
      service.createBlog('author-1', {
        title: 'My First Post',
        content: 'Some descriptive blog content here.',
        image: {
          url: 'https://untrusted.example.com/img.png',
          publicId: 'untrusted/img',
        },
      }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: BLOG_MESSAGES.INVALID_IMAGE_SOURCE,
    });

    expect(blogRepository.create).not.toHaveBeenCalled();
  });

  it('updateBlog forbids non-owners with 403 and deletes replaced image for owner', async () => {
    const { service, blogRepository, mediaStorageService } = makeDeps();

    await expect(
      service.updateBlog(sampleBlog.id, 'other-user', { title: 'Hacked' }),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.FORBIDDEN,
      message: BLOG_MESSAGES.BLOG_FORBIDDEN,
    });
    expect(blogRepository.updateById).not.toHaveBeenCalled();

    await service.updateBlog(sampleBlog.id, 'author-1', {
      title: 'Updated Title',
      image: {
        url: 'https://res.cloudinary.com/demo/image/upload/v1/blog-mng/posts/author-1/new.jpg',
        publicId: 'blog-mng/posts/author-1/new',
      },
    });

    expect(blogRepository.updateById).toHaveBeenCalledTimes(1);
    expect(mediaStorageService.deleteImage).toHaveBeenCalledWith(
      'blog-mng/posts/author-1/old',
    );
  });

  it('deleteBlog forbids non-owners and soft-deletes blog while preserving Cloudinary image', async () => {
    const { service, blogRepository, mediaStorageService } = makeDeps();

    await expect(
      service.deleteBlog(sampleBlog.id, 'other-user'),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.FORBIDDEN,
    });
    expect(blogRepository.softDeleteById).not.toHaveBeenCalled();

    await service.deleteBlog(sampleBlog.id, 'author-1');
    expect(blogRepository.softDeleteById).toHaveBeenCalledWith(sampleBlog.id);
    expect(mediaStorageService.deleteImage).not.toHaveBeenCalled();
  });
});
