import { v2 as cloudinary } from 'cloudinary';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HTTP_STATUS } from '../../src/constants/httpStatus';
import { BLOG_MESSAGES } from '../../src/constants/messages';
import { CloudinaryStorageService } from '../../src/modules/blogs/services/cloudinaryStorage.service';

describe('CloudinaryStorageService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('generateUploadSignature scopes folder to userId and returns signed params', () => {
    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
      uploadPreset: 'blog_preset',
      allowedFormats: 'jpg,png,webp',
      maxFileBytes: 5242880,
    });

    const result = service.generateUploadSignature('user-1');

    expect(result).toEqual({
      uploadUrl: 'https://api.cloudinary.com/v1_1/demo-cloud/image/upload',
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      folder: 'blog-mng/posts/user-1',
      allowedFormats: 'jpg,png,webp',
      maxFileBytes: 5242880,
      uploadPreset: 'blog_preset',
      timestamp: expect.any(Number),
      signature: expect.stringMatching(/^[a-f0-9]+$/),
    });
  });

  it('generateUploadSignature throws AppError 500 when credentials are missing', () => {
    const service = new CloudinaryStorageService({
      cloudName: '',
      apiKey: '',
      apiSecret: '',
      folder: 'blog-mng/posts',
    });

    expect(() => service.generateUploadSignature('user-1')).toThrowError();
    try {
      service.generateUploadSignature('user-1');
    } catch (error) {
      expect(error).toMatchObject({
        name: 'AppError',
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      });
    }
  });

  it('verifyUploadedImage rejects untrusted URL before calling Cloudinary', async () => {
    const resourceSpy = vi.spyOn(cloudinary.api, 'resource');
    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
    });

    await expect(
      service.verifyUploadedImage(
        {
          url: 'https://evil.example.com/abc.jpg',
          publicId: 'blog-mng/posts/user-1/abc',
        },
        'user-1',
      ),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: BLOG_MESSAGES.INVALID_IMAGE_SOURCE,
    });

    expect(resourceSpy).not.toHaveBeenCalled();
  });

  it('verifyUploadedImage rejects cross-user publicId without deleting original owner asset', async () => {
    vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({
      public_id: 'blog-mng/posts/user-a/secret',
      secure_url:
        'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-a/secret.jpg',
      resource_type: 'image',
      format: 'jpg',
      bytes: 102400,
    });
    const destroySpy = vi.spyOn(cloudinary.uploader, 'destroy');

    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
    });

    await expect(
      service.verifyUploadedImage(
        {
          url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-a/secret.jpg',
          publicId: 'blog-mng/posts/user-a/secret',
        },
        'user-b',
      ),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: BLOG_MESSAGES.INVALID_IMAGE_SOURCE,
    });

    expect(destroySpy).not.toHaveBeenCalled();
  });

  it('verifyUploadedImage accepts matching publicId prefix or dynamic asset_folder and returns canonical image', async () => {
    vi.spyOn(cloudinary.api, 'resource')
      .mockResolvedValueOnce({
        public_id: 'blog-mng/posts/user-1/abc',
        secure_url:
          'https://res.cloudinary.com/demo-cloud/image/upload/v2/blog-mng/posts/user-1/abc.webp',
        resource_type: 'image',
        format: 'webp',
        bytes: 102400,
      })
      .mockResolvedValueOnce({
        public_id: 'randomid123',
        asset_folder: 'blog-mng/posts/user-1',
        secure_url:
          'https://res.cloudinary.com/demo-cloud/image/upload/v2/randomid123.png',
        resource_type: 'image',
        format: 'png',
        bytes: 102400,
      });

    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
      allowedFormats: 'jpg,jpeg,png,webp,gif',
      maxFileBytes: 5242880,
    });

    const verified1 = await service.verifyUploadedImage(
      {
        url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-1/abc.webp',
        publicId: 'blog-mng/posts/user-1/abc',
      },
      'user-1',
    );
    expect(verified1.publicId).toBe('blog-mng/posts/user-1/abc');

    const verified2 = await service.verifyUploadedImage(
      {
        url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/randomid123.png',
        publicId: 'randomid123',
      },
      'user-1',
    );
    expect(verified2.publicId).toBe('randomid123');
  });

  it('verifyUploadedImage rejects disallowed formats or oversized files and deletes invalid asset', async () => {
    const resourceSpy = vi
      .spyOn(cloudinary.api, 'resource')
      .mockResolvedValueOnce({
        public_id: 'blog-mng/posts/user-1/bad-svg',
        secure_url:
          'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-1/bad-svg.svg',
        resource_type: 'image',
        format: 'svg',
        bytes: 1024,
      })
      .mockResolvedValueOnce({
        public_id: 'blog-mng/posts/user-1/too-big',
        secure_url:
          'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-1/too-big.png',
        resource_type: 'image',
        format: 'png',
        bytes: 9_000_000,
      });
    const destroySpy = vi
      .spyOn(cloudinary.uploader, 'destroy')
      .mockResolvedValue({ result: 'ok' });

    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
      allowedFormats: 'jpg,jpeg,png,webp,gif',
      maxFileBytes: 5 * 1024 * 1024,
    });

    await expect(
      service.verifyUploadedImage(
        {
          url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-1/bad-svg.svg',
          publicId: 'blog-mng/posts/user-1/bad-svg',
        },
        'user-1',
      ),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: BLOG_MESSAGES.IMAGE_FORMAT_NOT_ALLOWED,
    });
    expect(destroySpy).toHaveBeenCalledWith('blog-mng/posts/user-1/bad-svg');

    await expect(
      service.verifyUploadedImage(
        {
          url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/blog-mng/posts/user-1/too-big.png',
          publicId: 'blog-mng/posts/user-1/too-big',
        },
        'user-1',
      ),
    ).rejects.toMatchObject({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: BLOG_MESSAGES.IMAGE_SIZE_EXCEEDED,
    });
    expect(destroySpy).toHaveBeenCalledWith('blog-mng/posts/user-1/too-big');
    expect(resourceSpy).toHaveBeenCalledTimes(2);
  });

  it('deleteImage calls cloudinary.uploader.destroy when configured', async () => {
    const destroySpy = vi
      .spyOn(cloudinary.uploader, 'destroy')
      .mockResolvedValue({ result: 'ok' });

    const service = new CloudinaryStorageService({
      cloudName: 'demo-cloud',
      apiKey: 'demo-api-key',
      apiSecret: 'demo-api-secret',
      folder: 'blog-mng/posts',
    });

    await service.deleteImage('blog-mng/posts/user-1/abc');

    expect(destroySpy).toHaveBeenCalledWith('blog-mng/posts/user-1/abc');
  });
});
